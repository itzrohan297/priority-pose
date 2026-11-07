/**
 * useMediaPipe — Real MediaPipe Pose Landmarker hook
 *
 * Uses @mediapipe/tasks-vision PoseLandmarker in VIDEO mode.
 * Loads the model WASM and model asset via CDN (jsDelivr mirror of the
 * official @mediapipe CDN). Zero cost — uses official free assets.
 *
 * Architecture:
 *   Video frame → PoseLandmarker.detectForVideo → NormalizedLandmarks
 *   → Joint angles → Pose score → Guidance feedback
 */
"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  LM,
  POSE_CONNECTIONS,
  type Landmark,
  type PoseClassification,
  type PoseMatchResult,
  comparePoseToReference,
  classifyPose,
  calculateAngle,
  normalizeLandmarks,
} from "@/lib/camera/poseMatcher";
import { getReferenceLandmarksForPose } from "@/data/referencePoses";

// Re-export core pose matching utilities and types
export {
  LM,
  POSE_CONNECTIONS,
  type Landmark,
  type PoseClassification,
  type PoseMatchResult,
  comparePoseToReference,
  classifyPose,
  calculateAngle,
  normalizeLandmarks,
  getReferenceLandmarksForPose,
};

export interface PoseResult {
  landmarks: Landmark[][] | null;
  worldLandmarks: Landmark[][] | null;
  timestampMs: number;
}

export type DetectorStatus =
  | "idle"
  | "loading"
  | "ready"
  | "detecting"
  | "error"
  | "unsupported";

// ── Hook ──────────────────────────────────────────────────────────────────────

export interface UseMediaPipeOptions {
  enabled: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onResult?: (result: PoseResult) => void;
}

export function useMediaPipe({ enabled, videoRef, onResult }: UseMediaPipeOptions) {
  const [status, setStatus] = useState<DetectorStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const landmarkerRef = useRef<unknown>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimestampRef = useRef<number>(-1);

  const stopDetection = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  // Load the PoseLandmarker
  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    async function load() {
      setStatus("loading");
      setError(null);

      try {
        // Dynamic import keeps @mediapipe out of the SSR bundle
        const vision = await import("@mediapipe/tasks-vision");
        const { FilesetResolver, PoseLandmarker } = vision;

        if (cancelled) return;

        // WASM runtime — official CDN
        const wasmFileset = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );

        if (cancelled) return;

        const landmarker = await PoseLandmarker.createFromOptions(wasmFileset, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        if (cancelled) return;

        landmarkerRef.current = landmarker;
        setStatus("ready");
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        // GPU delegate failure — retry with CPU
        if (msg.includes("GPU") || msg.includes("delegate")) {
          try {
            const vision2 = await import("@mediapipe/tasks-vision");
            const { FilesetResolver: FR2, PoseLandmarker: PL2 } = vision2;
            const wasmFileset2 = await FR2.forVisionTasks(
              "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
            );
            const landmarker2 = await PL2.createFromOptions(wasmFileset2, {
              baseOptions: {
                modelAssetPath:
                  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
                delegate: "CPU",
              },
              runningMode: "VIDEO",
              numPoses: 1,
              minPoseDetectionConfidence: 0.5,
              minPosePresenceConfidence: 0.5,
              minTrackingConfidence: 0.5,
            });
            if (cancelled) return;
            landmarkerRef.current = landmarker2;
            setStatus("ready");
            return;
          } catch {
            // fall through to outer error
          }
        }
        setStatus("error");
        setError(`MediaPipe failed to load: ${msg}. Check your internet connection.`);
      }
    }

    load();
    return () => { cancelled = true; stopDetection(); };
  }, [enabled, stopDetection]);

  // Detection loop
  useEffect(() => {
    if (status !== "ready" || !enabled) return;

    const video = videoRef.current;
    if (!video) return;

    function detect(timestampMs: number) {
      if (!video || video.readyState < 2) {
        rafRef.current = requestAnimationFrame(detect);
        return;
      }

      // Guard: never send the same timestamp twice
      if (timestampMs <= lastTimestampRef.current) {
        rafRef.current = requestAnimationFrame(detect);
        return;
      }
      lastTimestampRef.current = timestampMs;

      const lm = landmarkerRef.current as {
        detectForVideo: (v: HTMLVideoElement, t: number) => PoseResult;
      } | null;

      if (!lm) {
        rafRef.current = requestAnimationFrame(detect);
        return;
      }

      try {
        const result = lm.detectForVideo(video, timestampMs);
        setStatus("detecting");
        onResult?.(result);
      } catch {
        // Skip this frame on transient errors
      }

      rafRef.current = requestAnimationFrame(detect);
    }

    // Wait briefly for video to be truly playing
    const tid = setTimeout(() => {
      if (video && video.readyState >= 2) {
        rafRef.current = requestAnimationFrame(detect);
      } else {
        const onPlay = () => {
          rafRef.current = requestAnimationFrame(detect);
          video?.removeEventListener("playing", onPlay);
        };
        video?.addEventListener("playing", onPlay);
      }
    }, 500);

    return () => {
      clearTimeout(tid);
      stopDetection();
    };
  }, [status, enabled, videoRef, onResult, stopDetection]);

  return { status, error, stopDetection };
}

// ── Drawing utilities ─────────────────────────────────────────────────────────

export function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: Landmark[],
  mirrored: boolean,
  w: number,
  h: number,
  colour = "rgba(201,169,110,0.9)",
  dotColour = "rgba(201,169,110,1.0)"
) {
  const px = (lm: Landmark) => ({
    x: mirrored ? (1 - lm.x) * w : lm.x * w,
    y: lm.y * h,
  });

  // Lines
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";

  for (const [a, b] of POSE_CONNECTIONS) {
    const la = landmarks[a];
    const lb = landmarks[b];
    if (!la || !lb) continue;
    if ((la.visibility ?? 1) < 0.4 || (lb.visibility ?? 1) < 0.4) continue;

    const pa = px(la);
    const pb = px(lb);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }

  // Dots on joints
  ctx.fillStyle = dotColour;
  for (const lm of landmarks) {
    if ((lm.visibility ?? 1) < 0.4) continue;
    const p = px(lm);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Joint angle utility ───────────────────────────────────────────────────────

export function angleBetween(
  a: Landmark,
  b: Landmark,  // vertex
  c: Landmark
): number {
  const ab = { x: a.x - b.x, y: a.y - b.y };
  const cb = { x: c.x - b.x, y: c.y - b.y };
  const dot = ab.x * cb.x + ab.y * cb.y;
  const cross = ab.x * cb.y - ab.y * cb.x;
  return (Math.atan2(Math.abs(cross), dot) * 180) / Math.PI;
}

// ── Ghost Reference Skeleton Overlay ──────────────────────────────────────────

export function drawReferenceGhost(
  ctx: CanvasRenderingContext2D,
  reference: Landmark[],
  mirrored: boolean,
  w: number,
  h: number,
  ghostColour = "rgba(201, 169, 110, 0.28)",
  ghostDotColour = "rgba(201, 169, 110, 0.45)"
) {
  drawSkeleton(ctx, reference, mirrored, w, h, ghostColour, ghostDotColour);
}

// ── Pose similarity scoring ───────────────────────────────────────────────────

/**
 * Computes a 0–100 score comparing detected landmarks against a reference
 * landmark set. Uses deterministic joint-angle and normalized position
 * matching with actionable feedback.
 */
export function computePoseScore(
  detected: Landmark[],
  reference?: Landmark[]
): {
  score: number;
  feedback: string[];
  classification?: PoseClassification;
  isCompleteBody?: boolean;
} {
  const result = comparePoseToReference(detected, reference);
  return {
    score: result.score,
    feedback: result.feedback,
    classification: result.classification,
    isCompleteBody: result.isCompleteBody,
  };
}
