/**
 * schema.ts — Pose Intelligence Dataset & Landmark Schema
 *
 * Formal data schemas for pose reference datasets, landmark vectors,
 * annotations, and training/validation dataset formats.
 */

import type { Landmark, PoseCategoryType, JointAngleSet } from "@/lib/camera/poseMatcher";

export type SampleLicense = "synthetic-canonical" | "consented-user" | "open-source-cc0";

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
