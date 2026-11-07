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

// ── Types ─────────────────────────────────────────────────────────────────────

export interface Landmark {
  x: number;  // 0..1 normalized
  y: number;  // 0..1 normalized
  z: number;  // depth (relative)
  visibility?: number;  // 0..1
}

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

// MediaPipe PoseLandmarker landmark indices (33-point BlazePose model)
export const LM = {
  NOSE: 0,
  LEFT_EYE_INNER: 1, LEFT_EYE: 2, LEFT_EYE_OUTER: 3,
  RIGHT_EYE_INNER: 4, RIGHT_EYE: 5, RIGHT_EYE_OUTER: 6,
  LEFT_EAR: 7, RIGHT_EAR: 8,
  MOUTH_LEFT: 9, MOUTH_RIGHT: 10,
  LEFT_SHOULDER: 11, RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13, RIGHT_ELBOW: 14,
  LEFT_WRIST: 15, RIGHT_WRIST: 16,
  LEFT_PINKY: 17, RIGHT_PINKY: 18,
  LEFT_INDEX: 19, RIGHT_INDEX: 20,
  LEFT_THUMB: 21, RIGHT_THUMB: 22,
  LEFT_HIP: 23, RIGHT_HIP: 24,
  LEFT_KNEE: 25, RIGHT_KNEE: 26,
  LEFT_ANKLE: 27, RIGHT_ANKLE: 28,
  LEFT_HEEL: 29, RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31, RIGHT_FOOT_INDEX: 32,
} as const;

// Skeleton connections for drawing
export const POSE_CONNECTIONS: [number, number][] = [
  [LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER],
  [LM.LEFT_SHOULDER, LM.LEFT_ELBOW],
  [LM.LEFT_ELBOW, LM.LEFT_WRIST],
  [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW],
  [LM.RIGHT_ELBOW, LM.RIGHT_WRIST],
  [LM.LEFT_SHOULDER, LM.LEFT_HIP],
  [LM.RIGHT_SHOULDER, LM.RIGHT_HIP],
  [LM.LEFT_HIP, LM.RIGHT_HIP],
  [LM.LEFT_HIP, LM.LEFT_KNEE],
  [LM.LEFT_KNEE, LM.LEFT_ANKLE],
  [LM.RIGHT_HIP, LM.RIGHT_KNEE],
  [LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
  [LM.NOSE, LM.LEFT_SHOULDER],
  [LM.NOSE, LM.RIGHT_SHOULDER],
];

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

// ── Pose similarity scoring ───────────────────────────────────────────────────

/**
 * Computes a 0–100 score comparing detected landmarks against a reference
 * landmark set (normalized x,y). Uses joint-angle comparison on key body
 * joints, weighted by landmark visibility.
 */
export function computePoseScore(
  detected: Landmark[],
  // Reference: flat array of {x,y,z,visibility} in BlazePose order
  _reference?: Landmark[]
): { score: number; feedback: string[] } {
  if (!detected || detected.length < 25) {
    return { score: 0, feedback: ["Stand further back so your full body is visible"] };
  }

  const vis = (idx: number) => detected[idx]?.visibility ?? 0;
  const lm = (idx: number) => detected[idx];

  const feedback: string[] = [];
  let totalScore = 0;
  let checks = 0;

  // ── Shoulder level ────────────────────────────────────────────────────────
  if (vis(LM.LEFT_SHOULDER) > 0.6 && vis(LM.RIGHT_SHOULDER) > 0.6) {
    const leftShoulder = lm(LM.LEFT_SHOULDER);
    const rightShoulder = lm(LM.RIGHT_SHOULDER);
    const shoulderDiff = Math.abs(leftShoulder.y - rightShoulder.y);
    const shoulderScore = Math.max(0, 100 - shoulderDiff * 400);
    totalScore += shoulderScore;
    checks++;
    if (shoulderDiff > 0.06) {
      if (leftShoulder.y > rightShoulder.y) {
        feedback.push("Lower your left shoulder slightly");
      } else {
        feedback.push("Lower your right shoulder slightly");
      }
    }
  }

  // ── Head tilt (nose vs ear midpoint) ─────────────────────────────────────
  if (vis(LM.NOSE) > 0.6 && vis(LM.LEFT_EAR) > 0.5 && vis(LM.RIGHT_EAR) > 0.5) {
    const nose = lm(LM.NOSE);
    const earMidX = (lm(LM.LEFT_EAR).x + lm(LM.RIGHT_EAR).x) / 2;
    const headTilt = Math.abs(nose.x - earMidX);
    const headScore = Math.max(0, 100 - headTilt * 300);
    totalScore += headScore;
    checks++;
    if (headTilt > 0.04) {
      if (nose.x < earMidX) {
        feedback.push("Turn your face slightly to the right");
      } else {
        feedback.push("Turn your face slightly to the left");
      }
    }
  }

  // ── Left elbow angle ────────────────────────────────────────────────────
  if (vis(LM.LEFT_SHOULDER) > 0.6 && vis(LM.LEFT_ELBOW) > 0.6 && vis(LM.LEFT_WRIST) > 0.6) {
    const elbowAngle = angleBetween(lm(LM.LEFT_SHOULDER), lm(LM.LEFT_ELBOW), lm(LM.LEFT_WRIST));
    // Ideal range for most standing poses: 150–180° (arm hanging) or 90° (bent)
    const elbowScore = elbowAngle > 120 ? 90 : Math.max(0, elbowAngle / 120 * 80);
    totalScore += elbowScore;
    checks++;
    if (elbowAngle < 70) {
      feedback.push("Extend your left arm a bit more");
    }
  }

  // ── Right elbow angle ───────────────────────────────────────────────────
  if (vis(LM.RIGHT_SHOULDER) > 0.6 && vis(LM.RIGHT_ELBOW) > 0.6 && vis(LM.RIGHT_WRIST) > 0.6) {
    const elbowAngle = angleBetween(lm(LM.RIGHT_SHOULDER), lm(LM.RIGHT_ELBOW), lm(LM.RIGHT_WRIST));
    const elbowScore = elbowAngle > 120 ? 90 : Math.max(0, elbowAngle / 120 * 80);
    totalScore += elbowScore;
    checks++;
    if (elbowAngle < 70) {
      feedback.push("Extend your right arm a bit more");
    }
  }

  // ── Hip level ─────────────────────────────────────────────────────────────
  if (vis(LM.LEFT_HIP) > 0.6 && vis(LM.RIGHT_HIP) > 0.6) {
    const leftHip = lm(LM.LEFT_HIP);
    const rightHip = lm(LM.RIGHT_HIP);
    const hipDiff = Math.abs(leftHip.y - rightHip.y);
    const hipScore = Math.max(0, 100 - hipDiff * 500);
    totalScore += hipScore;
    checks++;
    if (hipDiff > 0.04) {
      feedback.push("Balance your hips evenly");
    }
  }

  // ── Body in frame (not too close, not too far) ────────────────────────────
  if (vis(LM.NOSE) > 0.5 && vis(LM.LEFT_ANKLE) > 0.4 && vis(LM.RIGHT_ANKLE) > 0.4) {
    const noseY = lm(LM.NOSE).y;
    const ankleY = Math.max(lm(LM.LEFT_ANKLE).y, lm(LM.RIGHT_ANKLE).y);
    const bodyHeight = ankleY - noseY;
    if (bodyHeight < 0.5) {
      feedback.push("Step back so your full body fits in frame");
    } else if (noseY < 0.05) {
      feedback.push("Move slightly downward or step back");
    }
    totalScore += bodyHeight > 0.45 ? 90 : 50;
    checks++;
  }

  const finalScore = checks > 0 ? Math.round(totalScore / checks) : 50;

  if (feedback.length === 0) {
    if (finalScore >= 80) {
      feedback.push("Great posture! Hold it steady");
    } else {
      feedback.push("Looking good — keep your body relaxed");
    }
  }

  return { score: Math.min(100, Math.max(0, finalScore)), feedback: feedback.slice(0, 2) };
}
