/**
 * useMediaPipe — Real MediaPipe Pose Landmarker hook
 *
 * Uses @mediapipe/tasks-vision PoseLandmarker in VIDEO mode.
 * Loads the model WASM and model asset via CDN (jsDelivr mirror of the
 * official @mediapipe CDN). Zero cost — uses official free assets.
 *
 * Architecture:
 *   Video frame → PoseLandmarker.detectForVideo → NormalizedLandmarks
 *   → Joint angles → Pose score → Framing & guidance feedback
 */
"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  LM,
  POSE_CONNECTIONS,
  type Landmark,
  type PoseClassification,
  type PoseMatchResult,
  type FramingGuidance,
  type BodyOrientation,
  type PoseMatchOptions,
  comparePoseToReference,
  classifyPose,
  calculateAngle,
  normalizeLandmarks,
  mirrorLandmarks,
  checkFramingGuidance,
  detectBodyOrientation,
  detectOccludedLimbs,
} from "@/lib/camera/poseMatcher";
import {
  getReferenceLandmarksForPose,
  getReferenceRecordForPose,
  getAllReferenceRecords,
  POSE_REFERENCE_DATASET,
} from "@/data/referencePoses";

// Re-export core pose matching utilities and types
export {
  LM,
  POSE_CONNECTIONS,
  type Landmark,
  type PoseClassification,
  type PoseMatchResult,
  type FramingGuidance,
  type BodyOrientation,
  type PoseMatchOptions,
  comparePoseToReference,
  classifyPose,
  calculateAngle,
  normalizeLandmarks,
  mirrorLandmarks,
  checkFramingGuidance,
  detectBodyOrientation,
  detectOccludedLimbs,
  getReferenceLandmarksForPose,
  getReferenceRecordForPose,
  getAllReferenceRecords,
  POSE_REFERENCE_DATASET,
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
    return () => {
      cancelled = true;
      stopDetection();
      if (landmarkerRef.current) {
        try {
          (landmarkerRef.current as { close?: () => void })?.close?.();
        } catch {
          // Ignore
        }
        landmarkerRef.current = null;
      }
    };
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
    let onPlayHandler: (() => void) | null = null;
    const tid = setTimeout(() => {
      if (video && video.readyState >= 2) {
        rafRef.current = requestAnimationFrame(detect);
      } else {
        onPlayHandler = () => {
          rafRef.current = requestAnimationFrame(detect);
          video?.removeEventListener("playing", onPlayHandler!);
          onPlayHandler = null;
        };
        video?.addEventListener("playing", onPlayHandler);
      }
    }, 500);

    return () => {
      clearTimeout(tid);
      if (onPlayHandler && video) {
        video.removeEventListener("playing", onPlayHandler);
      }
      stopDetection();
    };
  }, [status, enabled, videoRef, onResult, stopDetection]);

  return { status, error, stopDetection };
}

// ── Drawing utilities ─────────────────────────────────────────────────────────

/**
 * Draws the detected user skeleton with solid lines and joint points.
 */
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
  ctx.save();
  ctx.setLineDash([]);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";

  for (const [a, b] of POSE_CONNECTIONS) {
    const la = landmarks[a];
    const lb = landmarks[b];
    if (!la || !lb) continue;
    if ((la.visibility ?? 1) < 0.35 || (lb.visibility ?? 1) < 0.35) continue;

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
    if ((lm.visibility ?? 1) < 0.35) continue;
    const p = px(lm);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draws a dotted target skeleton overlay with anatomically correct keypoints:
 * Head circle/oval, shoulders, elbows, wrists, hips, knees, and ankles.
 * Changes color to bright emerald green when the user achieves alignment.
 */
export function drawDottedTargetSkeleton(
  ctx: CanvasRenderingContext2D,
  reference: Landmark[],
  mirrored: boolean,
  w: number,
  h: number,
  isAligned = false
) {
  if (!reference || reference.length === 0) return;

  const px = (lm: Landmark) => ({
    x: mirrored ? (1 - lm.x) * w : lm.x * w,
    y: lm.y * h,
  });

  const lineColor = isAligned ? "rgba(16, 185, 129, 0.85)" : "rgba(201, 169, 110, 0.55)";
  const jointFill = isAligned ? "rgba(16, 185, 129, 0.95)" : "rgba(201, 169, 110, 0.75)";
  const ringColor = isAligned ? "rgba(16, 185, 129, 0.35)" : "rgba(201, 169, 110, 0.25)";

  ctx.save();

  // 1. Dotted skeleton connections
  ctx.setLineDash([4, 6]);
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 2.0;
  ctx.lineCap = "round";

  for (const [a, b] of POSE_CONNECTIONS) {
    const la = reference[a];
    const lb = reference[b];
    if (!la || !lb) continue;
    if ((la.visibility ?? 1) < 0.3 || (lb.visibility ?? 1) < 0.3) continue;

    const pa = px(la);
    const pb = px(lb);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }

  // 2. Anatomically correct head contour
  const nose = reference[LM.NOSE];
  const ls = reference[LM.LEFT_SHOULDER];
  const rs = reference[LM.RIGHT_SHOULDER];
  if (nose && ls && rs) {
    const pNose = px(nose);
    const pLS = px(ls);
    const pRS = px(rs);
    const headRadius = Math.max(16, Math.hypot(pLS.x - pRS.x, pLS.y - pRS.y) * 0.24);

    ctx.beginPath();
    ctx.ellipse(pNose.x, pNose.y, headRadius * 0.85, headRadius * 1.1, 0, 0, Math.PI * 2);
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // 3. Anatomical joint nodes with target rings
  // Key anatomical joint indices: shoulders, elbows, wrists, hips, knees, ankles
  const targetJoints = [
    LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER,
    LM.LEFT_ELBOW, LM.RIGHT_ELBOW,
    LM.LEFT_WRIST, LM.RIGHT_WRIST,
    LM.LEFT_HIP, LM.RIGHT_HIP,
    LM.LEFT_KNEE, LM.RIGHT_KNEE,
    LM.LEFT_ANKLE, LM.RIGHT_ANKLE,
  ];

  ctx.setLineDash([]);
  for (const idx of targetJoints) {
    const lm = reference[idx];
    if (!lm || (lm.visibility ?? 1) < 0.3) continue;
    const p = px(lm);

    // Outer target ring
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = ringColor;
    ctx.fill();

    // Inner node
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = jointFill;
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Ghost reference silhouette overlay.
 */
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

// ── Lighting / Luminance Check ────────────────────────────────────────────────

let sampleCanvas: HTMLCanvasElement | null = null;

/**
 * Checks frame brightness by sampling a lightweight 32x32 pixel thumbnail.
 * Completely client-side, runs in under 1ms.
 */
export function checkFrameLuminance(video: HTMLVideoElement): { isLowLight: boolean; averageLuminance: number } {
  try {
    if (!video || video.readyState < 2 || !video.videoWidth) {
      return { isLowLight: false, averageLuminance: 128 };
    }

    if (!sampleCanvas && typeof document !== "undefined") {
      sampleCanvas = document.createElement("canvas");
      sampleCanvas.width = 32;
      sampleCanvas.height = 32;
    }

    if (!sampleCanvas) {
      return { isLowLight: false, averageLuminance: 128 };
    }

    const ctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return { isLowLight: false, averageLuminance: 128 };

    ctx.drawImage(video, 0, 0, 32, 32);
    const data = ctx.getImageData(0, 0, 32, 32).data;

    let totalLuma = 0;
    const pixelCount = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      // Perceived luminance standard formula: 0.299 R + 0.587 G + 0.114 B
      totalLuma += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    }

    const avg = totalLuma / pixelCount;
    return {
      isLowLight: avg < 42,
      averageLuminance: Math.round(avg),
    };
  } catch {
    return { isLowLight: false, averageLuminance: 128 };
  }
}

// ── Pose similarity scoring ───────────────────────────────────────────────────

/**
 * Computes a 0–100 score comparing detected landmarks against a reference
 * landmark set. Uses deterministic joint-angle and normalized position
 * matching with actionable feedback.
 */
export function computePoseScore(
  detected: Landmark[],
  reference?: Landmark[],
  options?: PoseMatchOptions
): {
  score: number;
  scoreConfidence: number;
  isScoreAvailable: boolean;
  feedback: string[];
  classification?: PoseClassification;
  isCompleteBody?: boolean;
  framing?: FramingGuidance;
  occludedLimbs?: string[];
} {
  const result = comparePoseToReference(detected, reference, options);
  return {
    score: result.score,
    scoreConfidence: result.scoreConfidence,
    isScoreAvailable: result.isScoreAvailable,
    feedback: result.feedback,
    classification: result.classification,
    isCompleteBody: result.isCompleteBody,
    framing: result.framing,
    occludedLimbs: result.occludedLimbs,
  };
}
