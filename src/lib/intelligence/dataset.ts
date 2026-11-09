/**
 * dataset.ts — Pose Benchmark Dataset Generator & Splitter
 *
 * Produces balanced benchmark and training/validation datasets of poses
 * annotated with ground-truth joint angles and classifications.
 */

import {
  REF_STANDING_CONFIDENT,
  REF_STANDING_CROSSED,
  REF_HAND_ON_HIP,
  REF_SITTING_RELAXED,
  REF_WALKING_DYNAMIC,
  REF_LEANING_WALL,
} from "@/data/referencePoses";
import { normalizeLandmarks, extractJointAngles } from "@/lib/camera/poseMatcher";
import type { PoseDataset, PoseDatasetSample } from "./schema";

export function createCanonicalBenchmarkDataset(): PoseDataset {
  const samples: PoseDatasetSample[] = [
    {
      id: "sample-001",
      name: "Confident Standing Hands in Pockets",
      slug: "confident-standing-hands-in-pockets",
      category: "standing",
      difficulty: "beginner",
      gender: "unisex",
      landmarks: REF_STANDING_CONFIDENT,
      normalizedLandmarks: normalizeLandmarks(REF_STANDING_CONFIDENT),
      jointAngles: extractJointAngles(REF_STANDING_CONFIDENT),
      tags: ["standing", "casual", "confident", "beginner"],
      license: "synthetic-canonical",
      createdDate: "2026-11-07",
    },
    {
      id: "sample-002",
      name: "Arms Crossed Standing",
      slug: "arms-crossed-standing",
      category: "standing",
      difficulty: "beginner",
      gender: "unisex",
      landmarks: REF_STANDING_CROSSED,
      normalizedLandmarks: normalizeLandmarks(REF_STANDING_CROSSED),
      jointAngles: extractJointAngles(REF_STANDING_CROSSED),
      tags: ["standing", "professional", "power", "crossed-arms"],
      license: "synthetic-canonical",
      createdDate: "2026-11-07",
    },
    {
      id: "sample-003",
      name: "One Hand on Hip",
      slug: "one-hand-on-hip",
      category: "standing",
      difficulty: "beginner",
      gender: "female",
      landmarks: REF_HAND_ON_HIP,
      normalizedLandmarks: normalizeLandmarks(REF_HAND_ON_HIP),
      jointAngles: extractJointAngles(REF_HAND_ON_HIP),
      tags: ["standing", "fashion", "editorial"],
      license: "synthetic-canonical",
      createdDate: "2026-11-07",
    },
    {
      id: "sample-004",
      name: "Relaxed Cafe Seated Pose",
      slug: "relaxed-cafe-sitting",
      category: "sitting",
      difficulty: "beginner",
      gender: "unisex",
      landmarks: REF_SITTING_RELAXED,
      normalizedLandmarks: normalizeLandmarks(REF_SITTING_RELAXED),
      jointAngles: extractJointAngles(REF_SITTING_RELAXED),
      tags: ["sitting", "cafe", "relaxed", "lifestyle"],
      license: "synthetic-canonical",
      createdDate: "2026-11-07",
    },
    {
      id: "sample-005",
      name: "Dynamic City Stride",
      slug: "dynamic-city-stride",
      category: "walking",
      difficulty: "intermediate",
      gender: "unisex",
      landmarks: REF_WALKING_DYNAMIC,
      normalizedLandmarks: normalizeLandmarks(REF_WALKING_DYNAMIC),
      jointAngles: extractJointAngles(REF_WALKING_DYNAMIC),
      tags: ["walking", "motion", "street", "urban"],
      license: "synthetic-canonical",
      createdDate: "2026-11-07",
    },
    {
      id: "sample-006",
      name: "Casual Wall Lean",
      slug: "casual-wall-lean",
      category: "leaning",
      difficulty: "beginner",
      gender: "unisex",
      landmarks: REF_LEANING_WALL,
      normalizedLandmarks: normalizeLandmarks(REF_LEANING_WALL),
      jointAngles: extractJointAngles(REF_LEANING_WALL),
      tags: ["leaning", "wall", "casual", "street"],
      license: "synthetic-canonical",
      createdDate: "2026-11-07",
    },
  ];

  const distribution = {
    standing: samples.filter((s) => s.category === "standing").length,
    sitting: samples.filter((s) => s.category === "sitting").length,
    leaning: samples.filter((s) => s.category === "leaning").length,
    walking: samples.filter((s) => s.category === "walking").length,
    dynamic: samples.filter((s) => s.category === "dynamic").length,
    supported: samples.filter((s) => s.category === "supported").length,
    unknown: 0,
  };

  return {
    version: "1.0.0",
    name: "Priority Pose Canonical Benchmark v1",
    description: "Standardized reference pose landmark vectors for evaluation and model calibration",
    split: "benchmark",
    totalSamples: samples.length,
    classDistribution: distribution,
    samples,
  };
}

/**
 * Splits a dataset into training and validation subsets.
 */
export function splitDataset(
  dataset: PoseDataset,
  trainRatio = 0.8
): { train: PoseDataset; val: PoseDataset } {
  const trainCount = Math.round(dataset.samples.length * trainRatio);
  const trainSamples = dataset.samples.slice(0, trainCount);
  const valSamples = dataset.samples.slice(trainCount);

  return {
    train: {
      ...dataset,
      split: "train",
      totalSamples: trainSamples.length,
      samples: trainSamples,
    },
    val: {
      ...dataset,
      split: "val",
      totalSamples: valSamples.length,
      samples: valSamples,
    },
  };
}
