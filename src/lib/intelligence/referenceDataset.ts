/**
 * referenceDataset.ts — Versioned Reference Dataset Architecture for 30 Poses
 *
 * Provides typed, versioned reference records for all 30 poses in the catalogue.
 * Includes:
 * - 33 MediaPipe landmark slots
 * - Torso-normalized coordinates
 * - Required & optional landmarks and joints based on camera framing
 * - Body orientation & camera framing metadata
 * - Explicit provenance tracking ("synthetic-canonical", "synthetic-template", "extracted-image", "reviewed-ground-truth")
 * - Quality & confidence metadata
 */

import { LM, type Landmark, type JointAngleSet, normalizeLandmarks, extractJointAngles } from "@/lib/camera/poseMatcher";
import type {
  PoseReferenceRecord,
  ReferenceProvenance,
  ReferenceBodyOrientation,
  CameraFraming,
  CameraAngleType,
} from "./schema";

export const REFERENCE_DATASET_VERSION = "1.0.0";

/**
 * Helper to construct a 33-slot MediaPipe landmark array with explicit coordinates.
 * Slots not specified are explicitly marked as unavailable (x=0, y=0, z=0, visibility=0).
 */
export function build33Landmarks(points: Record<number, { x: number; y: number; z?: number; visibility?: number }>): Landmark[] {
  const lms: Landmark[] = [];
  for (let i = 0; i < 33; i++) {
    const pt = points[i];
    if (pt) {
      lms.push({
        x: pt.x,
        y: pt.y,
        z: pt.z ?? 0,
        visibility: pt.visibility ?? 0.95,
      });
    } else {
      lms.push({ x: 0, y: 0, z: 0, visibility: 0 });
    }
  }
  return lms;
}

export const REF_STANDING_CONFIDENT: Landmark[] = build33Landmarks({
  0: { x: 0.50, y: 0.16 }, 7: { x: 0.46, y: 0.15 }, 8: { x: 0.54, y: 0.15 },
  11: { x: 0.40, y: 0.28 }, 12: { x: 0.60, y: 0.28 },
  13: { x: 0.36, y: 0.42 }, 14: { x: 0.64, y: 0.42 },
  15: { x: 0.42, y: 0.53 }, 16: { x: 0.58, y: 0.53 },
  23: { x: 0.44, y: 0.52 }, 24: { x: 0.56, y: 0.52 },
  25: { x: 0.43, y: 0.72 }, 26: { x: 0.57, y: 0.72 },
  27: { x: 0.42, y: 0.90 }, 28: { x: 0.58, y: 0.90 },
});

export const REF_STANDING_CROSSED: Landmark[] = build33Landmarks({
  0: { x: 0.50, y: 0.16 }, 7: { x: 0.46, y: 0.15 }, 8: { x: 0.54, y: 0.15 },
  11: { x: 0.40, y: 0.28 }, 12: { x: 0.60, y: 0.28 },
  13: { x: 0.38, y: 0.39 }, 14: { x: 0.62, y: 0.39 },
  15: { x: 0.56, y: 0.38 }, 16: { x: 0.44, y: 0.38 },
  23: { x: 0.44, y: 0.52 }, 24: { x: 0.56, y: 0.52 },
  25: { x: 0.43, y: 0.72 }, 26: { x: 0.57, y: 0.72 },
  27: { x: 0.42, y: 0.90 }, 28: { x: 0.58, y: 0.90 },
});

export const REF_HAND_ON_HIP: Landmark[] = build33Landmarks({
  0: { x: 0.50, y: 0.16 },
  11: { x: 0.40, y: 0.28 }, 12: { x: 0.60, y: 0.28 },
  13: { x: 0.32, y: 0.40 }, 14: { x: 0.63, y: 0.42 },
  15: { x: 0.42, y: 0.51 }, 16: { x: 0.61, y: 0.55 },
  23: { x: 0.43, y: 0.52 }, 24: { x: 0.55, y: 0.52 },
  25: { x: 0.42, y: 0.72 }, 26: { x: 0.56, y: 0.72 },
  27: { x: 0.41, y: 0.90 }, 28: { x: 0.57, y: 0.90 },
});

export const REF_SITTING_RELAXED: Landmark[] = build33Landmarks({
  0: { x: 0.50, y: 0.20 },
  11: { x: 0.42, y: 0.34 }, 12: { x: 0.58, y: 0.34 },
  13: { x: 0.38, y: 0.46 }, 14: { x: 0.62, y: 0.46 },
  15: { x: 0.48, y: 0.54 }, 16: { x: 0.56, y: 0.54 },
  23: { x: 0.44, y: 0.54 }, 24: { x: 0.56, y: 0.54 },
  25: { x: 0.36, y: 0.63 }, 26: { x: 0.64, y: 0.63 },
  27: { x: 0.40, y: 0.84 }, 28: { x: 0.60, y: 0.84 },
});

export const REF_WALKING_DYNAMIC: Landmark[] = build33Landmarks({
  0: { x: 0.51, y: 0.17 },
  11: { x: 0.43, y: 0.29 }, 12: { x: 0.59, y: 0.29 },
  13: { x: 0.38, y: 0.42 }, 14: { x: 0.64, y: 0.40 },
  15: { x: 0.44, y: 0.53 }, 16: { x: 0.68, y: 0.50 },
  23: { x: 0.46, y: 0.52 }, 24: { x: 0.56, y: 0.52 },
  25: { x: 0.38, y: 0.68 }, 26: { x: 0.60, y: 0.73 },
  27: { x: 0.32, y: 0.88 }, 28: { x: 0.64, y: 0.86 },
});

export const REF_LEANING_WALL: Landmark[] = build33Landmarks({
  0: { x: 0.43, y: 0.18 },
  11: { x: 0.35, y: 0.30 }, 12: { x: 0.54, y: 0.32 },
  13: { x: 0.32, y: 0.44 }, 14: { x: 0.58, y: 0.44 },
  15: { x: 0.40, y: 0.54 }, 16: { x: 0.54, y: 0.54 },
  23: { x: 0.45, y: 0.54 }, 24: { x: 0.56, y: 0.54 },
  25: { x: 0.44, y: 0.73 }, 26: { x: 0.54, y: 0.74 },
  27: { x: 0.44, y: 0.91 }, 28: { x: 0.53, y: 0.91 },
});

export const REF_SIDE_PROFILE_STANDING: Landmark[] = build33Landmarks({
  0: { x: 0.46, y: 0.16 }, 7: { x: 0.52, y: 0.15 },
  8: { x: 0.50, y: 0.15, visibility: 0.3 },
  11: { x: 0.48, y: 0.28 }, 12: { x: 0.52, y: 0.28, visibility: 0.4 },
  13: { x: 0.46, y: 0.42 }, 14: { x: 0.50, y: 0.42, visibility: 0.3 },
  15: { x: 0.47, y: 0.53 }, 16: { x: 0.50, y: 0.53, visibility: 0.3 },
  23: { x: 0.49, y: 0.52 }, 24: { x: 0.51, y: 0.52, visibility: 0.4 },
  25: { x: 0.48, y: 0.72 }, 26: { x: 0.52, y: 0.72, visibility: 0.4 },
  27: { x: 0.47, y: 0.90 }, 28: { x: 0.52, y: 0.90, visibility: 0.4 },
});

export const REF_THREE_QUARTER_STANDING: Landmark[] = build33Landmarks({
  0: { x: 0.48, y: 0.16 }, 7: { x: 0.44, y: 0.15 }, 8: { x: 0.53, y: 0.15 },
  11: { x: 0.43, y: 0.28 }, 12: { x: 0.56, y: 0.29 },
  13: { x: 0.38, y: 0.42 }, 14: { x: 0.60, y: 0.42 },
  15: { x: 0.43, y: 0.53 }, 16: { x: 0.57, y: 0.53 },
  23: { x: 0.46, y: 0.52 }, 24: { x: 0.54, y: 0.52 },
  25: { x: 0.44, y: 0.72 }, 26: { x: 0.55, y: 0.72 },
  27: { x: 0.43, y: 0.90 }, 28: { x: 0.56, y: 0.90 },
});

interface ReferenceDraftInput {
  poseId: string;
  slug: string;
  name: string;
  category: PoseReferenceRecord["category"];
  framing: CameraFraming;
  cameraAngle: CameraAngleType;
  orientation: ReferenceBodyOrientation;
  landmarks?: Landmark[];
  points?: Record<number, { x: number; y: number; z?: number; visibility?: number }>;
  requiredLandmarks: number[];
  optionalLandmarks?: number[];
  requiredJoints: (keyof JointAngleSet)[];
  provenance?: ReferenceProvenance;
  sourceNote?: string;
}

function createReferenceRecord(input: ReferenceDraftInput): PoseReferenceRecord {
  const rawLandmarks = input.landmarks ?? build33Landmarks(input.points ?? {});
  const normalizedLandmarks = normalizeLandmarks(rawLandmarks);
  const targetJointAngles = extractJointAngles(rawLandmarks, 0.3);

  // Compute confidence based on required landmarks
  const requiredVisibilities = input.requiredLandmarks.map((idx) => rawLandmarks[idx]?.visibility ?? 0);
  const avgConfidence = requiredVisibilities.length > 0
    ? requiredVisibilities.reduce((a, b) => a + b, 0) / requiredVisibilities.length
    : 0.9;

  const provenance = input.provenance ?? "synthetic-canonical";

  return {
    poseId: input.poseId,
    slug: input.slug,
    name: input.name,
    category: input.category,
    framing: input.framing,
    cameraAngle: input.cameraAngle,
    orientation: input.orientation,
    landmarks: rawLandmarks,
    normalizedLandmarks,
    targetJointAngles,
    requiredLandmarks: input.requiredLandmarks,
    optionalLandmarks: input.optionalLandmarks ?? [],
    requiredJoints: input.requiredJoints,
    provenance,
    version: REFERENCE_DATASET_VERSION,
    metadata: {
      datasetVersion: REFERENCE_DATASET_VERSION,
      qualityScore: 0.95,
      landmarkConfidence: Math.round(avgConfidence * 100) / 100,
      sourceNote: input.sourceNote ?? "Standardized canonical template calibrated for studio matching",
      authorReviewStatus: "synthetic-canonical",
      lastReviewedDate: "2026-11-09",
      imageProvenance: {
        license: "synthetic-canonical",
        verificationStatus: "synthetic",
        consentConfirmed: true,
      },
    },
  };
}

// ── Complete 30-Pose Reference Dataset ────────────────────────────────────────

export const POSE_REFERENCE_DATASET: PoseReferenceRecord[] = [
  // 1. Confident Standing – Hands in Pockets
  createReferenceRecord({
    poseId: "pose-001",
    slug: "confident-standing-hands-in-pockets",
    name: "Confident Standing – Hands in Pockets",
    category: "standing",
    framing: "full-body",
    cameraAngle: "front",
    orientation: "front",
    landmarks: REF_STANDING_CONFIDENT,
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE, LM.LEFT_ANKLE, LM.RIGHT_ANKLE],
    optionalLandmarks: [LM.LEFT_WRIST, LM.RIGHT_WRIST],
    requiredJoints: ["leftShoulder", "rightShoulder", "leftHip", "rightHip", "leftKnee", "rightKnee", "spineAngle"],
  }),

  // 2. Arms Crossed — Power Stance
  createReferenceRecord({
    poseId: "pose-002",
    slug: "arms-crossed-standing",
    name: "Arms Crossed — Power Stance",
    category: "standing",
    framing: "medium",
    cameraAngle: "front",
    orientation: "front",
    landmarks: REF_STANDING_CROSSED,
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, LM.LEFT_WRIST, LM.RIGHT_WRIST, LM.LEFT_HIP, LM.RIGHT_HIP],
    optionalLandmarks: [LM.LEFT_KNEE, LM.RIGHT_KNEE],
    requiredJoints: ["leftElbow", "rightElbow", "leftShoulder", "rightShoulder", "spineAngle"],
  }),

  // 3. Over-the-Shoulder Glance
  createReferenceRecord({
    poseId: "pose-003",
    slug: "over-shoulder-glance",
    name: "Over-the-Shoulder Glance",
    category: "standing",
    framing: "full-body",
    cameraAngle: "three-quarter",
    orientation: "three_quarter_right",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE],
    requiredJoints: ["leftShoulder", "rightShoulder", "spineAngle"],
    points: {
      0: { x: 0.45, y: 0.17 }, 7: { x: 0.43, y: 0.16 }, 8: { x: 0.51, y: 0.16 },
      11: { x: 0.42, y: 0.29 }, 12: { x: 0.55, y: 0.29 },
      13: { x: 0.37, y: 0.42 }, 14: { x: 0.59, y: 0.42 },
      15: { x: 0.41, y: 0.53 }, 16: { x: 0.57, y: 0.53 },
      23: { x: 0.45, y: 0.52 }, 24: { x: 0.55, y: 0.52 },
      25: { x: 0.44, y: 0.72 }, 26: { x: 0.56, y: 0.72 },
      27: { x: 0.43, y: 0.90 }, 28: { x: 0.57, y: 0.90 },
    },
  }),

  // 4. Sitting on Steps — Casual
  createReferenceRecord({
    poseId: "pose-004",
    slug: "sitting-steps-casual",
    name: "Sitting on Steps — Casual",
    category: "sitting",
    framing: "medium",
    cameraAngle: "front",
    orientation: "front",
    landmarks: REF_SITTING_RELAXED,
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE],
    requiredJoints: ["leftHip", "rightHip", "leftKnee", "rightKnee", "spineAngle"],
  }),

  // 5. Ground Sit — Knees Up
  createReferenceRecord({
    poseId: "pose-005",
    slug: "sitting-ground-knees-up",
    name: "Ground Sit — Knees Up",
    category: "sitting",
    framing: "full-body",
    cameraAngle: "front",
    orientation: "front",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE],
    requiredJoints: ["leftHip", "rightHip", "leftKnee", "rightKnee", "spineAngle"],
    points: {
      0: { x: 0.50, y: 0.24 },
      11: { x: 0.42, y: 0.38 }, 12: { x: 0.58, y: 0.38 },
      13: { x: 0.36, y: 0.49 }, 14: { x: 0.64, y: 0.49 },
      15: { x: 0.46, y: 0.50 }, 16: { x: 0.54, y: 0.50 },
      23: { x: 0.45, y: 0.68 }, 24: { x: 0.55, y: 0.68 },
      25: { x: 0.43, y: 0.50 }, 26: { x: 0.57, y: 0.50 },
      27: { x: 0.44, y: 0.75 }, 28: { x: 0.56, y: 0.75 },
    },
  }),

  // 6. Walking Fashion Week
  createReferenceRecord({
    poseId: "pose-006",
    slug: "walking-fashion-week",
    name: "Walking Fashion Week",
    category: "walking",
    framing: "full-body",
    cameraAngle: "front",
    orientation: "front",
    landmarks: REF_WALKING_DYNAMIC,
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE, LM.LEFT_ANKLE, LM.RIGHT_ANKLE],
    requiredJoints: ["leftHip", "rightHip", "leftKnee", "rightKnee", "spineAngle"],
  }),

  // 7. Hand in Hair — Windswept Look
  createReferenceRecord({
    poseId: "pose-007",
    slug: "hand-in-hair-windswept",
    name: "Hand in Hair — Windswept Look",
    category: "standing",
    framing: "medium",
    cameraAngle: "three-quarter",
    orientation: "three_quarter_left",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST, LM.LEFT_HIP, LM.RIGHT_HIP],
    requiredJoints: ["rightElbow", "rightShoulder", "leftShoulder", "spineAngle"],
    points: {
      0: { x: 0.49, y: 0.17 },
      11: { x: 0.41, y: 0.29 }, 12: { x: 0.57, y: 0.29 },
      13: { x: 0.38, y: 0.42 }, 14: { x: 0.64, y: 0.25 },
      15: { x: 0.42, y: 0.53 }, 16: { x: 0.53, y: 0.15 }, // hand in hair near head
      23: { x: 0.44, y: 0.53 }, 24: { x: 0.56, y: 0.53 },
      25: { x: 0.43, y: 0.72 }, 26: { x: 0.57, y: 0.72 },
      27: { x: 0.42, y: 0.90 }, 28: { x: 0.58, y: 0.90 },
    },
  }),

  // 8. Classic Professional Headshot
  createReferenceRecord({
    poseId: "pose-008",
    slug: "professional-headshot-classic",
    name: "Classic Professional Headshot",
    category: "standing",
    framing: "close-up",
    cameraAngle: "three-quarter",
    orientation: "three_quarter_left",
    requiredLandmarks: [LM.NOSE, LM.LEFT_EYE, LM.RIGHT_EYE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER],
    optionalLandmarks: [LM.LEFT_HIP, LM.RIGHT_HIP],
    requiredJoints: ["leftShoulder", "rightShoulder", "shoulderTilt"],
    points: {
      0: { x: 0.48, y: 0.26 }, 2: { x: 0.46, y: 0.24 }, 5: { x: 0.52, y: 0.24 },
      7: { x: 0.43, y: 0.24 }, 8: { x: 0.54, y: 0.24 },
      11: { x: 0.36, y: 0.44 }, 12: { x: 0.62, y: 0.46 },
      13: { x: 0.32, y: 0.62 }, 14: { x: 0.67, y: 0.62 },
      23: { x: 0.42, y: 0.85, visibility: 0.4 }, 24: { x: 0.58, y: 0.85, visibility: 0.4 },
    },
  }),

  // 9. Desk Leaning — Office Professional
  createReferenceRecord({
    poseId: "pose-009",
    slug: "desk-leaning-professional",
    name: "Desk Leaning — Office Professional",
    category: "leaning",
    framing: "medium",
    cameraAngle: "three-quarter",
    orientation: "three_quarter_right",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE],
    requiredJoints: ["leftShoulder", "rightShoulder", "leftHip", "rightHip", "spineAngle"],
    points: {
      0: { x: 0.46, y: 0.19 },
      11: { x: 0.38, y: 0.32 }, 12: { x: 0.56, y: 0.32 },
      13: { x: 0.34, y: 0.46 }, 14: { x: 0.59, y: 0.46 },
      15: { x: 0.39, y: 0.55 }, 16: { x: 0.55, y: 0.55 },
      23: { x: 0.44, y: 0.54 }, 24: { x: 0.56, y: 0.54 },
      25: { x: 0.42, y: 0.74 }, 26: { x: 0.54, y: 0.74 },
      27: { x: 0.42, y: 0.91 }, 28: { x: 0.53, y: 0.91 },
    },
  }),

  // 10. Arms Wide Open — Travel
  createReferenceRecord({
    poseId: "pose-010",
    slug: "arms-wide-open-travel",
    name: "Arms Wide Open — Travel",
    category: "standing",
    framing: "environmental",
    cameraAngle: "front",
    orientation: "front",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, LM.LEFT_WRIST, LM.RIGHT_WRIST, LM.LEFT_HIP, LM.RIGHT_HIP],
    requiredJoints: ["leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "spineAngle"],
    points: {
      0: { x: 0.50, y: 0.20 },
      11: { x: 0.44, y: 0.32 }, 12: { x: 0.56, y: 0.32 },
      13: { x: 0.32, y: 0.32 }, 14: { x: 0.68, y: 0.32 }, // extended arms
      15: { x: 0.20, y: 0.32 }, 16: { x: 0.80, y: 0.32 },
      23: { x: 0.45, y: 0.54 }, 24: { x: 0.55, y: 0.54 },
      25: { x: 0.44, y: 0.74 }, 26: { x: 0.56, y: 0.74 },
      27: { x: 0.43, y: 0.91 }, 28: { x: 0.57, y: 0.91 },
    },
  }),

  // 11. Contemplative Gaze — Travel
  createReferenceRecord({
    poseId: "pose-011",
    slug: "looking-away-travel-contemplative",
    name: "Contemplative Gaze — Travel",
    category: "standing",
    framing: "full-body",
    cameraAngle: "three-quarter",
    orientation: "three_quarter_left",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE],
    requiredJoints: ["leftShoulder", "rightShoulder", "leftHip", "rightHip", "spineAngle"],
    points: {
      0: { x: 0.44, y: 0.17 },
      11: { x: 0.42, y: 0.29 }, 12: { x: 0.56, y: 0.29 },
      13: { x: 0.38, y: 0.42 }, 14: { x: 0.60, y: 0.42 },
      15: { x: 0.42, y: 0.53 }, 16: { x: 0.58, y: 0.53 },
      23: { x: 0.45, y: 0.52 }, 24: { x: 0.55, y: 0.52 },
      25: { x: 0.44, y: 0.72 }, 26: { x: 0.56, y: 0.72 },
      27: { x: 0.43, y: 0.90 }, 28: { x: 0.57, y: 0.90 },
    },
  }),

  // 12. Walking Along the Shoreline
  createReferenceRecord({
    poseId: "pose-012",
    slug: "beach-walking-waves",
    name: "Walking Along the Shoreline",
    category: "walking",
    framing: "full-body",
    cameraAngle: "three-quarter",
    orientation: "three_quarter_right",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE, LM.LEFT_ANKLE, LM.RIGHT_ANKLE],
    requiredJoints: ["leftHip", "rightHip", "leftKnee", "rightKnee", "spineAngle"],
    points: {
      0: { x: 0.49, y: 0.17 },
      11: { x: 0.43, y: 0.29 }, 12: { x: 0.57, y: 0.29 },
      13: { x: 0.38, y: 0.41 }, 14: { x: 0.62, y: 0.41 },
      15: { x: 0.42, y: 0.53 }, 16: { x: 0.64, y: 0.53 },
      23: { x: 0.45, y: 0.52 }, 24: { x: 0.55, y: 0.52 },
      25: { x: 0.40, y: 0.69 }, 26: { x: 0.59, y: 0.73 },
      27: { x: 0.36, y: 0.88 }, 28: { x: 0.62, y: 0.87 },
    },
  }),

  // 13. Gym Flex — Classic Bicep Pose
  createReferenceRecord({
    poseId: "pose-013",
    slug: "gym-flex-bicep",
    name: "Gym Flex — Classic Bicep Pose",
    category: "standing",
    framing: "medium",
    cameraAngle: "front",
    orientation: "front",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST, LM.LEFT_HIP, LM.RIGHT_HIP],
    requiredJoints: ["rightElbow", "rightShoulder", "leftShoulder", "spineAngle"],
    points: {
      0: { x: 0.50, y: 0.16 },
      11: { x: 0.40, y: 0.28 }, 12: { x: 0.60, y: 0.28 },
      13: { x: 0.35, y: 0.42 }, 14: { x: 0.72, y: 0.32 }, // flexed elbow
      15: { x: 0.42, y: 0.52 }, 16: { x: 0.68, y: 0.22 }, // wrist up near head
      23: { x: 0.44, y: 0.52 }, 24: { x: 0.56, y: 0.52 },
      25: { x: 0.43, y: 0.72 }, 26: { x: 0.57, y: 0.72 },
      27: { x: 0.42, y: 0.90 }, 28: { x: 0.58, y: 0.90 },
    },
  }),

  // 14. Couple — Forehead Touch
  createReferenceRecord({
    poseId: "pose-014",
    slug: "couple-forehead-touch",
    name: "Couple — Forehead Touch",
    category: "standing",
    framing: "close-up",
    cameraAngle: "front",
    orientation: "front",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER],
    optionalLandmarks: [LM.LEFT_HIP, LM.RIGHT_HIP],
    requiredJoints: ["leftShoulder", "rightShoulder", "shoulderTilt"],
    points: {
      0: { x: 0.48, y: 0.28 },
      11: { x: 0.36, y: 0.45 }, 12: { x: 0.60, y: 0.45 },
      13: { x: 0.32, y: 0.62 }, 14: { x: 0.64, y: 0.62 },
      15: { x: 0.40, y: 0.75 }, 16: { x: 0.56, y: 0.75 },
      23: { x: 0.43, y: 0.85, visibility: 0.4 }, 24: { x: 0.57, y: 0.85, visibility: 0.4 },
    },
  }),

  // 15. Couple — Walking Together
  createReferenceRecord({
    poseId: "pose-015",
    slug: "couple-walking-together",
    name: "Couple — Walking Together",
    category: "walking",
    framing: "full-body",
    cameraAngle: "three-quarter",
    orientation: "three_quarter_left",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE],
    requiredJoints: ["leftHip", "rightHip", "leftKnee", "rightKnee", "spineAngle"],
    points: {
      0: { x: 0.47, y: 0.17 },
      11: { x: 0.41, y: 0.29 }, 12: { x: 0.55, y: 0.29 },
      13: { x: 0.37, y: 0.41 }, 14: { x: 0.59, y: 0.41 },
      15: { x: 0.41, y: 0.53 }, 16: { x: 0.61, y: 0.53 },
      23: { x: 0.44, y: 0.52 }, 24: { x: 0.54, y: 0.52 },
      25: { x: 0.41, y: 0.69 }, 26: { x: 0.57, y: 0.73 },
      27: { x: 0.38, y: 0.88 }, 28: { x: 0.60, y: 0.87 },
    },
  }),

  // 16. Mirror Selfie — Outfit Check
  createReferenceRecord({
    poseId: "pose-016",
    slug: "mirror-selfie-outfit-check",
    name: "Mirror Selfie — Outfit Check",
    category: "standing",
    framing: "full-body",
    cameraAngle: "front",
    orientation: "front",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST, LM.LEFT_HIP, LM.RIGHT_HIP],
    requiredJoints: ["rightElbow", "rightShoulder", "leftShoulder", "spineAngle"],
    points: {
      0: { x: 0.49, y: 0.16 },
      11: { x: 0.40, y: 0.28 }, 12: { x: 0.60, y: 0.28 },
      13: { x: 0.36, y: 0.42 }, 14: { x: 0.62, y: 0.36 }, // right hand holding phone at chest
      15: { x: 0.42, y: 0.52 }, 16: { x: 0.53, y: 0.32 }, // phone at chest
      23: { x: 0.44, y: 0.52 }, 24: { x: 0.56, y: 0.52 },
      25: { x: 0.43, y: 0.72 }, 26: { x: 0.57, y: 0.72 },
      27: { x: 0.42, y: 0.90 }, 28: { x: 0.58, y: 0.90 },
    },
  }),

  // 17. Chin Up — Editorial Look
  createReferenceRecord({
    poseId: "pose-017",
    slug: "chin-up-editorial-look",
    name: "Chin Up — Editorial Look",
    category: "standing",
    framing: "medium",
    cameraAngle: "low-angle",
    orientation: "front",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP],
    requiredJoints: ["leftShoulder", "rightShoulder", "spineAngle", "shoulderTilt"],
    points: {
      0: { x: 0.50, y: 0.14 }, // chin/nose high
      11: { x: 0.39, y: 0.29 }, 12: { x: 0.61, y: 0.29 },
      13: { x: 0.35, y: 0.43 }, 14: { x: 0.65, y: 0.43 },
      15: { x: 0.40, y: 0.54 }, 16: { x: 0.60, y: 0.54 },
      23: { x: 0.44, y: 0.53 }, 24: { x: 0.56, y: 0.53 },
      25: { x: 0.43, y: 0.73 }, 26: { x: 0.57, y: 0.73 },
      27: { x: 0.42, y: 0.90 }, 28: { x: 0.58, y: 0.90 },
    },
  }),

  // 18. Sitting — Back to Camera
  createReferenceRecord({
    poseId: "pose-018",
    slug: "sitting-back-to-camera",
    name: "Sitting — Back to Camera",
    category: "sitting",
    framing: "environmental",
    cameraAngle: "front",
    orientation: "back",
    requiredLandmarks: [LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP],
    optionalLandmarks: [LM.NOSE],
    requiredJoints: ["leftShoulder", "rightShoulder", "spineAngle"],
    points: {
      0: { x: 0.50, y: 0.20, visibility: 0.4 }, // nose looking away
      11: { x: 0.42, y: 0.33 }, 12: { x: 0.58, y: 0.33 },
      13: { x: 0.37, y: 0.46 }, 14: { x: 0.63, y: 0.46 },
      15: { x: 0.45, y: 0.54 }, 16: { x: 0.55, y: 0.54 },
      23: { x: 0.44, y: 0.55 }, 24: { x: 0.56, y: 0.55 },
      25: { x: 0.40, y: 0.68 }, 26: { x: 0.60, y: 0.68 },
      27: { x: 0.42, y: 0.85 }, 28: { x: 0.58, y: 0.85 },
    },
  }),

  // 19. Casual Lean — Street Wall
  createReferenceRecord({
    poseId: "pose-019",
    slug: "casual-leaning-wall-street",
    name: "Casual Lean — Street Wall",
    category: "leaning",
    framing: "full-body",
    cameraAngle: "three-quarter",
    orientation: "three_quarter_left",
    landmarks: REF_LEANING_WALL,
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE],
    requiredJoints: ["leftShoulder", "rightShoulder", "leftHip", "rightHip", "spineAngle"],
  }),

  // 20. Hands Framing Face — Portrait
  createReferenceRecord({
    poseId: "pose-020",
    slug: "hands-on-face-portrait",
    name: "Hands Framing Face — Portrait",
    category: "standing",
    framing: "close-up",
    cameraAngle: "front",
    orientation: "front",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_WRIST, LM.RIGHT_WRIST],
    requiredJoints: ["leftElbow", "rightElbow", "leftShoulder", "rightShoulder"],
    points: {
      0: { x: 0.50, y: 0.25 },
      11: { x: 0.37, y: 0.46 }, 12: { x: 0.63, y: 0.46 },
      13: { x: 0.34, y: 0.36 }, 14: { x: 0.66, y: 0.36 },
      15: { x: 0.44, y: 0.28 }, 16: { x: 0.56, y: 0.28 }, // hands flanking cheeks
      23: { x: 0.43, y: 0.85, visibility: 0.4 }, 24: { x: 0.57, y: 0.85, visibility: 0.4 },
    },
  }),

  // 21. Jump for Joy
  createReferenceRecord({
    poseId: "pose-021",
    slug: "jumping-joy-outdoor",
    name: "Jump for Joy",
    category: "dynamic",
    framing: "full-body",
    cameraAngle: "front",
    orientation: "front",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, LM.LEFT_WRIST, LM.RIGHT_WRIST, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE],
    requiredJoints: ["leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftKnee", "rightKnee", "spineAngle"],
    points: {
      0: { x: 0.50, y: 0.12 },
      11: { x: 0.41, y: 0.24 }, 12: { x: 0.59, y: 0.24 },
      13: { x: 0.33, y: 0.16 }, 14: { x: 0.67, y: 0.16 }, // arms raised high V
      15: { x: 0.26, y: 0.08 }, 16: { x: 0.74, y: 0.08 },
      23: { x: 0.43, y: 0.46 }, 24: { x: 0.57, y: 0.46 },
      25: { x: 0.38, y: 0.60 }, 26: { x: 0.62, y: 0.60 }, // knees bent in air
      27: { x: 0.39, y: 0.74 }, 28: { x: 0.61, y: 0.74 }, // feet elevated off ground
    },
  }),

  // 22. Café Sitting — Lifestyle Shot
  createReferenceRecord({
    poseId: "pose-022",
    slug: "sitting-coffee-cafe-lifestyle",
    name: "Café Sitting — Lifestyle Shot",
    category: "sitting",
    framing: "medium",
    cameraAngle: "three-quarter",
    orientation: "three_quarter_left",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE],
    requiredJoints: ["leftHip", "rightHip", "leftKnee", "rightKnee", "spineAngle"],
    points: {
      0: { x: 0.48, y: 0.21 },
      11: { x: 0.41, y: 0.34 }, 12: { x: 0.58, y: 0.34 },
      13: { x: 0.37, y: 0.46 }, 14: { x: 0.62, y: 0.46 },
      15: { x: 0.47, y: 0.54 }, 16: { x: 0.56, y: 0.54 },
      23: { x: 0.44, y: 0.54 }, 24: { x: 0.56, y: 0.54 },
      25: { x: 0.37, y: 0.65 }, 26: { x: 0.63, y: 0.65 },
      27: { x: 0.40, y: 0.85 }, 28: { x: 0.60, y: 0.85 },
    },
  }),

  // 23. Traditional Standing — Ethnic Fashion
  createReferenceRecord({
    poseId: "pose-023",
    slug: "traditional-ethnic-standing",
    name: "Traditional Standing — Ethnic Fashion",
    category: "standing",
    framing: "full-body",
    cameraAngle: "three-quarter",
    orientation: "three_quarter_right",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE, LM.LEFT_ANKLE, LM.RIGHT_ANKLE],
    requiredJoints: ["leftShoulder", "rightShoulder", "leftHip", "rightHip", "leftKnee", "rightKnee", "spineAngle"],
    points: {
      0: { x: 0.49, y: 0.16 },
      11: { x: 0.42, y: 0.28 }, 12: { x: 0.58, y: 0.28 },
      13: { x: 0.37, y: 0.40 }, 14: { x: 0.63, y: 0.40 },
      15: { x: 0.46, y: 0.49 }, 16: { x: 0.54, y: 0.49 }, // hands clasped gracefully in front
      23: { x: 0.45, y: 0.52 }, 24: { x: 0.55, y: 0.52 },
      25: { x: 0.44, y: 0.72 }, 26: { x: 0.56, y: 0.72 },
      27: { x: 0.43, y: 0.90 }, 28: { x: 0.57, y: 0.90 },
    },
  }),

  // 24. Group — Friends Laughing
  createReferenceRecord({
    poseId: "pose-024",
    slug: "group-friends-laughing",
    name: "Group — Friends Laughing",
    category: "standing",
    framing: "full-body",
    cameraAngle: "front",
    orientation: "front",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP],
    requiredJoints: ["leftShoulder", "rightShoulder", "spineAngle"],
    points: {
      0: { x: 0.50, y: 0.17 },
      11: { x: 0.41, y: 0.29 }, 12: { x: 0.59, y: 0.29 },
      13: { x: 0.34, y: 0.39 }, 14: { x: 0.66, y: 0.39 }, // friendly arm-around gesture
      15: { x: 0.28, y: 0.35 }, 16: { x: 0.72, y: 0.35 },
      23: { x: 0.44, y: 0.52 }, 24: { x: 0.56, y: 0.52 },
      25: { x: 0.43, y: 0.72 }, 26: { x: 0.57, y: 0.72 },
      27: { x: 0.42, y: 0.90 }, 28: { x: 0.58, y: 0.90 },
    },
  }),

  // 25. Model Walk — Strong Editorial
  createReferenceRecord({
    poseId: "pose-025",
    slug: "model-strong-walk-editorial",
    name: "Model Walk — Strong Editorial",
    category: "walking",
    framing: "full-body",
    cameraAngle: "front",
    orientation: "front",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE, LM.LEFT_ANKLE, LM.RIGHT_ANKLE],
    requiredJoints: ["leftHip", "rightHip", "leftKnee", "rightKnee", "spineAngle"],
    points: {
      0: { x: 0.50, y: 0.15 },
      11: { x: 0.40, y: 0.27 }, 12: { x: 0.60, y: 0.27 },
      13: { x: 0.36, y: 0.39 }, 14: { x: 0.64, y: 0.41 },
      15: { x: 0.40, y: 0.51 }, 16: { x: 0.65, y: 0.53 },
      23: { x: 0.45, y: 0.51 }, 24: { x: 0.55, y: 0.51 },
      25: { x: 0.48, y: 0.67 }, 26: { x: 0.52, y: 0.73 }, // crossed runway stride
      27: { x: 0.50, y: 0.89 }, 28: { x: 0.53, y: 0.88 },
    },
  }),

  // 26. Golden Hour Silhouette
  createReferenceRecord({
    poseId: "pose-026",
    slug: "golden-hour-silhouette",
    name: "Golden Hour Silhouette",
    category: "standing",
    framing: "environmental",
    cameraAngle: "front",
    orientation: "front",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE],
    requiredJoints: ["leftShoulder", "rightShoulder", "spineAngle"],
    points: {
      0: { x: 0.48, y: 0.18 },
      11: { x: 0.42, y: 0.30 }, 12: { x: 0.58, y: 0.30 },
      13: { x: 0.36, y: 0.43 }, 14: { x: 0.64, y: 0.43 },
      15: { x: 0.42, y: 0.54 }, 16: { x: 0.58, y: 0.54 },
      23: { x: 0.45, y: 0.53 }, 24: { x: 0.55, y: 0.53 },
      25: { x: 0.44, y: 0.73 }, 26: { x: 0.56, y: 0.73 },
      27: { x: 0.43, y: 0.90 }, 28: { x: 0.57, y: 0.90 },
    },
  }),

  // 27. Reading — Library & Studious
  createReferenceRecord({
    poseId: "pose-027",
    slug: "reading-book-library",
    name: "Reading — Library & Studious",
    category: "sitting",
    framing: "medium",
    cameraAngle: "three-quarter",
    orientation: "three_quarter_right",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, LM.LEFT_WRIST, LM.RIGHT_WRIST, LM.LEFT_HIP, LM.RIGHT_HIP],
    requiredJoints: ["leftElbow", "rightElbow", "leftShoulder", "rightShoulder", "spineAngle"],
    points: {
      0: { x: 0.47, y: 0.22 }, // head tilted forward reading
      11: { x: 0.40, y: 0.34 }, 12: { x: 0.58, y: 0.34 },
      13: { x: 0.36, y: 0.47 }, 14: { x: 0.62, y: 0.47 },
      15: { x: 0.45, y: 0.52 }, 16: { x: 0.55, y: 0.52 }, // holding book at lap
      23: { x: 0.44, y: 0.55 }, 24: { x: 0.56, y: 0.55 },
      25: { x: 0.38, y: 0.66 }, 26: { x: 0.62, y: 0.66 },
      27: { x: 0.40, y: 0.85 }, 28: { x: 0.60, y: 0.85 },
    },
  }),

  // 28. Actor Portfolio — 3/4 Portrait
  createReferenceRecord({
    poseId: "pose-028",
    slug: "actor-portfolio-three-quarter",
    name: "Actor Portfolio — 3/4 Portrait",
    category: "standing",
    framing: "close-up",
    cameraAngle: "three-quarter",
    orientation: "three_quarter_left",
    requiredLandmarks: [LM.NOSE, LM.LEFT_EYE, LM.RIGHT_EYE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER],
    optionalLandmarks: [LM.LEFT_HIP, LM.RIGHT_HIP],
    requiredJoints: ["leftShoulder", "rightShoulder", "shoulderTilt"],
    points: {
      0: { x: 0.47, y: 0.25 }, 2: { x: 0.45, y: 0.23 }, 5: { x: 0.51, y: 0.23 },
      7: { x: 0.42, y: 0.23 }, 8: { x: 0.53, y: 0.23 },
      11: { x: 0.37, y: 0.43 }, 12: { x: 0.61, y: 0.45 },
      13: { x: 0.33, y: 0.60 }, 14: { x: 0.65, y: 0.60 },
      23: { x: 0.43, y: 0.85, visibility: 0.4 }, 24: { x: 0.57, y: 0.85, visibility: 0.4 },
    },
  }),

  // 29. Night Photography — City Lights
  createReferenceRecord({
    poseId: "pose-029",
    slug: "night-city-lights-bokeh",
    name: "Night Photography — City Lights",
    category: "standing",
    framing: "medium",
    cameraAngle: "front",
    orientation: "front",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP],
    requiredJoints: ["leftShoulder", "rightShoulder", "spineAngle"],
    points: {
      0: { x: 0.50, y: 0.17 },
      11: { x: 0.40, y: 0.29 }, 12: { x: 0.60, y: 0.29 },
      13: { x: 0.36, y: 0.42 }, 14: { x: 0.64, y: 0.42 },
      15: { x: 0.41, y: 0.53 }, 16: { x: 0.59, y: 0.53 },
      23: { x: 0.44, y: 0.53 }, 24: { x: 0.56, y: 0.53 },
      25: { x: 0.43, y: 0.73 }, 26: { x: 0.57, y: 0.73 },
      27: { x: 0.42, y: 0.90 }, 28: { x: 0.58, y: 0.90 },
    },
  }),

  // 30. Yoga & Meditation — Nature
  createReferenceRecord({
    poseId: "pose-030",
    slug: "yoga-nature-meditation",
    name: "Yoga & Meditation — Nature",
    category: "sitting",
    framing: "full-body",
    cameraAngle: "three-quarter",
    orientation: "three_quarter_left",
    requiredLandmarks: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, LM.LEFT_WRIST, LM.RIGHT_WRIST, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE],
    requiredJoints: ["leftElbow", "rightElbow", "leftShoulder", "rightShoulder", "leftHip", "rightHip", "leftKnee", "rightKnee", "spineAngle"],
    points: {
      0: { x: 0.50, y: 0.22 },
      11: { x: 0.42, y: 0.35 }, 12: { x: 0.58, y: 0.35 },
      13: { x: 0.35, y: 0.48 }, 14: { x: 0.65, y: 0.48 },
      15: { x: 0.32, y: 0.60 }, 16: { x: 0.68, y: 0.60 }, // hands resting on cross-legged knees
      23: { x: 0.44, y: 0.58 }, 24: { x: 0.56, y: 0.58 },
      25: { x: 0.30, y: 0.66 }, 26: { x: 0.70, y: 0.66 }, // knees wide in lotus
      27: { x: 0.42, y: 0.72 }, 28: { x: 0.58, y: 0.72 }, // ankles tucked under
    },
  }),
];

/**
 * Fast lookup map from poseId or slug to PoseReferenceRecord.
 */
const referenceMapBySlug = new Map<string, PoseReferenceRecord>();
const referenceMapById = new Map<string, PoseReferenceRecord>();

for (const record of POSE_REFERENCE_DATASET) {
  referenceMapBySlug.set(record.slug, record);
  referenceMapById.set(record.poseId, record);
}

export function getReferenceRecordForPose(idOrSlug: string): PoseReferenceRecord | undefined {
  if (!idOrSlug) return undefined;
  return referenceMapBySlug.get(idOrSlug) || referenceMapById.get(idOrSlug);
}

export function getAllReferenceRecords(): PoseReferenceRecord[] {
  return POSE_REFERENCE_DATASET;
}
