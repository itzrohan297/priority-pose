/**
 * referencePoses.ts — Canonical Reference Landmark Datasets
 *
 * Provides standardized 33-point MediaPipe BlazePose landmark vectors
 * for reference pose archetypes. Used for Camera Studio pose matching,
 * reference silhouette overlays, and pose intelligence training pipelines.
 */

import type { Landmark } from "@/lib/camera/poseMatcher";

// Helper to create a 33-landmark skeleton array
function createLandmarks(points: Record<number, { x: number; y: number; z?: number; visibility?: number }>): Landmark[] {
  const lms: Landmark[] = [];
  for (let i = 0; i < 33; i++) {
    if (points[i]) {
      lms.push({
        x: points[i].x,
        y: points[i].y,
        z: points[i].z ?? 0,
        visibility: points[i].visibility ?? 0.95,
      });
    } else {
      // Unavailable reference landmark: explicitly mark zero visibility
      lms.push({ x: 0, y: 0, z: 0, visibility: 0 });
    }
  }
  return lms;
}

/**
 * 1. Confident Standing (Hands near pockets / at sides)
 */
export const REF_STANDING_CONFIDENT: Landmark[] = createLandmarks({
  0: { x: 0.50, y: 0.16 }, // nose
  7: { x: 0.46, y: 0.15 }, // left ear
  8: { x: 0.54, y: 0.15 }, // right ear
  11: { x: 0.40, y: 0.28 }, // left shoulder
  12: { x: 0.60, y: 0.28 }, // right shoulder
  13: { x: 0.36, y: 0.42 }, // left elbow
  14: { x: 0.64, y: 0.42 }, // right elbow
  15: { x: 0.42, y: 0.53 }, // left wrist (near hip/pocket)
  16: { x: 0.58, y: 0.53 }, // right wrist (near hip/pocket)
  23: { x: 0.44, y: 0.52 }, // left hip
  24: { x: 0.56, y: 0.52 }, // right hip
  25: { x: 0.43, y: 0.72 }, // left knee
  26: { x: 0.57, y: 0.72 }, // right knee
  27: { x: 0.42, y: 0.90 }, // left ankle
  28: { x: 0.58, y: 0.90 }, // right ankle
});

/**
 * 2. Arms Crossed Standing
 */
export const REF_STANDING_CROSSED: Landmark[] = createLandmarks({
  0: { x: 0.50, y: 0.16 },
  7: { x: 0.46, y: 0.15 },
  8: { x: 0.54, y: 0.15 },
  11: { x: 0.40, y: 0.28 },
  12: { x: 0.60, y: 0.28 },
  13: { x: 0.38, y: 0.39 }, // left elbow bent
  14: { x: 0.62, y: 0.39 }, // right elbow bent
  15: { x: 0.56, y: 0.38 }, // left wrist crossed across chest
  16: { x: 0.44, y: 0.38 }, // right wrist crossed across chest
  23: { x: 0.44, y: 0.52 },
  24: { x: 0.56, y: 0.52 },
  25: { x: 0.43, y: 0.72 },
  26: { x: 0.57, y: 0.72 },
  27: { x: 0.42, y: 0.90 },
  28: { x: 0.58, y: 0.90 },
});

/**
 * 3. One Hand on Hip (Fashion / Power Standing)
 */
export const REF_HAND_ON_HIP: Landmark[] = createLandmarks({
  0: { x: 0.50, y: 0.16 },
  11: { x: 0.40, y: 0.28 },
  12: { x: 0.60, y: 0.28 },
  13: { x: 0.32, y: 0.40 }, // left elbow flared out
  14: { x: 0.63, y: 0.42 }, // right arm relaxed
  15: { x: 0.42, y: 0.51 }, // left hand on hip
  16: { x: 0.61, y: 0.55 },
  23: { x: 0.43, y: 0.52 },
  24: { x: 0.55, y: 0.52 },
  25: { x: 0.42, y: 0.72 },
  26: { x: 0.56, y: 0.72 },
  27: { x: 0.41, y: 0.90 },
  28: { x: 0.57, y: 0.90 },
});

/**
 * 4. Relaxed Seated Pose (Chair / Cafe - 3/4 angled view with bent knees & hips)
 */
export const REF_SITTING_RELAXED: Landmark[] = createLandmarks({
  0: { x: 0.50, y: 0.20 },
  11: { x: 0.42, y: 0.34 },
  12: { x: 0.58, y: 0.34 },
  13: { x: 0.38, y: 0.46 },
  14: { x: 0.62, y: 0.46 },
  15: { x: 0.48, y: 0.54 }, // resting on thighs
  16: { x: 0.56, y: 0.54 },
  23: { x: 0.44, y: 0.54 }, // seated hips
  24: { x: 0.56, y: 0.54 },
  25: { x: 0.36, y: 0.63 }, // thighs extended forward/out (hip angle ~100°)
  26: { x: 0.64, y: 0.63 },
  27: { x: 0.40, y: 0.84 }, // calves down (knee angle ~105°)
  28: { x: 0.60, y: 0.84 },
});

/**
 * 5. Dynamic Walking / Stride (One leg forward & bent, back leg extended)
 */
export const REF_WALKING_DYNAMIC: Landmark[] = createLandmarks({
  0: { x: 0.51, y: 0.17 },
  11: { x: 0.43, y: 0.29 },
  12: { x: 0.59, y: 0.29 },
  13: { x: 0.38, y: 0.42 },
  14: { x: 0.64, y: 0.40 },
  15: { x: 0.44, y: 0.53 },
  16: { x: 0.68, y: 0.50 },
  23: { x: 0.46, y: 0.52 },
  24: { x: 0.56, y: 0.52 },
  25: { x: 0.38, y: 0.68 }, // front leg bent in stride (knee angle ~140°)
  26: { x: 0.60, y: 0.73 }, // back leg straight trailing (knee angle ~175°)
  27: { x: 0.32, y: 0.88 }, // front foot forward
  28: { x: 0.64, y: 0.86 }, // back foot
});

/**
 * 6. Casual Wall Lean (Torso angled against vertical wall, shoulders shifted)
 */
export const REF_LEANING_WALL: Landmark[] = createLandmarks({
  0: { x: 0.43, y: 0.18 },
  11: { x: 0.35, y: 0.30 }, // shoulders noticeably shifted toward wall (left)
  12: { x: 0.54, y: 0.32 },
  13: { x: 0.32, y: 0.44 },
  14: { x: 0.58, y: 0.44 },
  15: { x: 0.40, y: 0.54 },
  16: { x: 0.54, y: 0.54 },
  23: { x: 0.45, y: 0.54 }, // hips stay centered/anchored
  24: { x: 0.56, y: 0.54 },
  25: { x: 0.44, y: 0.73 },
  26: { x: 0.54, y: 0.74 },
  27: { x: 0.44, y: 0.91 },
  28: { x: 0.53, y: 0.91 },
});

/**
 * 7. Side Profile Standing (Body rotated 90°, shoulders compressed horizontally)
 */
export const REF_SIDE_PROFILE_STANDING: Landmark[] = createLandmarks({
  0: { x: 0.46, y: 0.16 }, // nose pointing left
  7: { x: 0.52, y: 0.15 }, // left ear visible
  8: { x: 0.50, y: 0.15, visibility: 0.3 }, // right ear occluded
  11: { x: 0.48, y: 0.28 }, // left shoulder (front of profile)
  12: { x: 0.52, y: 0.28, visibility: 0.4 }, // right shoulder (back of profile)
  13: { x: 0.46, y: 0.42 }, // left elbow
  14: { x: 0.50, y: 0.42, visibility: 0.3 },
  15: { x: 0.47, y: 0.53 }, // left wrist
  16: { x: 0.50, y: 0.53, visibility: 0.3 },
  23: { x: 0.49, y: 0.52 }, // left hip
  24: { x: 0.51, y: 0.52, visibility: 0.4 },
  25: { x: 0.48, y: 0.72 }, // left knee
  26: { x: 0.52, y: 0.72, visibility: 0.4 },
  27: { x: 0.47, y: 0.90 }, // left ankle
  28: { x: 0.52, y: 0.90, visibility: 0.4 },
});

/**
 * 8. Three-Quarter Angle Standing (Editorial 45° stance)
 */
export const REF_THREE_QUARTER_STANDING: Landmark[] = createLandmarks({
  0: { x: 0.48, y: 0.16 },
  7: { x: 0.44, y: 0.15 },
  8: { x: 0.53, y: 0.15 },
  11: { x: 0.43, y: 0.28 }, // front shoulder
  12: { x: 0.56, y: 0.29 }, // angled back shoulder
  13: { x: 0.38, y: 0.42 },
  14: { x: 0.60, y: 0.42 },
  15: { x: 0.43, y: 0.53 },
  16: { x: 0.57, y: 0.53 },
  23: { x: 0.46, y: 0.52 },
  24: { x: 0.54, y: 0.52 },
  25: { x: 0.44, y: 0.72 },
  26: { x: 0.55, y: 0.72 },
  27: { x: 0.43, y: 0.90 },
  28: { x: 0.56, y: 0.90 },
});

/**
 * Map a pose slug, ID, or category to its best-fit canonical reference landmark set.
 */
export function getReferenceLandmarksForPose(slugOrCategory: string): Landmark[] {
  const s = (slugOrCategory || "").toLowerCase();

  if (s.includes("side") || s.includes("profile") || s.includes("lateral")) {
    return REF_SIDE_PROFILE_STANDING;
  }
  if (s.includes("three-quarter") || s.includes("3/4") || s.includes("quarter")) {
    return REF_THREE_QUARTER_STANDING;
  }
  if (s.includes("cross") || s.includes("arms-crossed")) {
    return REF_STANDING_CROSSED;
  }
  if (s.includes("sit") || s.includes("seated") || s.includes("cafe") || s.includes("chair")) {
    return REF_SITTING_RELAXED;
  }
  if (s.includes("walk") || s.includes("stride") || s.includes("motion") || s.includes("dynamic")) {
    return REF_WALKING_DYNAMIC;
  }
  if (s.includes("lean") || s.includes("wall")) {
    return REF_LEANING_WALL;
  }
  if (s.includes("hip") || s.includes("power") || s.includes("fashion")) {
    return REF_HAND_ON_HIP;
  }

  // Default confident standing
  return REF_STANDING_CONFIDENT;
}
