/**
 * schema.ts — Pose Intelligence Dataset, Landmark Schema & Reference Record Architecture
 *
 * Formal data schemas for pose reference datasets, landmark vectors,
 * annotations, validation reports, and training/benchmark pipelines.
 */

import type { Landmark, PoseCategoryType, JointAngleSet } from "@/lib/camera/poseMatcher";

export type SampleLicense = "synthetic-canonical" | "consented-user" | "open-source-cc0" | "proprietary-authorized";

export type ReferenceProvenance =
  | "synthetic-canonical"
  | "synthetic-template"
  | "extracted-image"
  | "reviewed-ground-truth";

export type ReferenceBodyOrientation =
  | "front"
  | "three_quarter"
  | "three_quarter_left"
  | "three_quarter_right"
  | "side_left"
  | "side_right"
  | "back";

export type CameraFraming = "full-body" | "medium" | "close-up" | "environmental";

export type CameraAngleType = "front" | "low-angle" | "high-angle" | "three-quarter" | "profile";

export interface ReferenceImageProvenance {
  imageUri?: string;
  license: string;
  attribution?: string;
  verificationStatus: "unverified" | "verified" | "synthetic";
  consentConfirmed: boolean;
}

export interface ReferenceMetadata {
  datasetVersion: string;
  qualityScore: number;                // 0..1 overall fidelity score
  landmarkConfidence: number;          // 0..1 average confidence of key landmarks
  sourceNote?: string;
  imageProvenance?: ReferenceImageProvenance;
  authorReviewStatus: "draft" | "approved" | "synthetic-canonical";
  lastReviewedDate?: string;
}

/**
 * Complete, versioned reference record for a pose in the catalogue.
 */
export interface PoseReferenceRecord {
  poseId: string;
  slug: string;
  name: string;
  category: PoseCategoryType;
  framing: CameraFraming;
  cameraAngle: CameraAngleType;
  orientation: ReferenceBodyOrientation;
  landmarks: Landmark[];               // 33 MediaPipe landmark slots (canonical frame space)
  normalizedLandmarks: Landmark[];     // 33 torso-normalized scale & translation invariant vectors
  targetJointAngles: JointAngleSet;    // Ground-truth anatomical angles
  requiredLandmarks: number[];         // Crucial landmark indices that must be visible to score
  optionalLandmarks: number[];         // Secondary landmark indices (hands, feet depending on framing)
  requiredJoints: (keyof JointAngleSet)[]; // Key joints that must be evaluated
  provenance: ReferenceProvenance;
  version: string;
  metadata: ReferenceMetadata;
}

export interface PoseDatasetSample {
  id: string;
  name: string;
  slug: string;
  category: PoseCategoryType;
  difficulty: "beginner" | "intermediate" | "advanced";
  gender: "male" | "female" | "unisex";
  landmarks: Landmark[];
  normalizedLandmarks: Landmark[];
  jointAngles: JointAngleSet;
  tags: string[];
  license: SampleLicense;
  createdDate: string;
}

export interface PoseDataset {
  version: string;
  name: string;
  description: string;
  split: "train" | "val" | "test" | "benchmark";
  totalSamples: number;
  classDistribution: Record<PoseCategoryType, number>;
  samples: PoseDatasetSample[];
}

export interface ClassificationConfusionMatrix {
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  trueNegatives: number;
  precision: number;
  recall: number;
  f1Score: number;
}

export interface PoseEvaluationMetrics {
  accuracy: number;                         // 0..1
  meanAngularErrorDeg: number;              // Average degrees mismatch across joints
  pckPercent: number;                       // Percentage of Correct Keypoints (@ threshold)
  perClassMetrics: Partial<Record<PoseCategoryType, ClassificationConfusionMatrix>>;
  totalEvaluated: number;
}
