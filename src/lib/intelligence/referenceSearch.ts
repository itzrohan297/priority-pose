/**
 * referenceSearch.ts — Geometric Reference Pose Similarity Ranking
 *
 * Compares live detected landmarks against the 30-pose reference dataset
 * to find the closest matching canonical or extracted poses.
 *
 * Note: Uses deterministic trigonometric and normalized vector heuristics.
 * Explicitly disclaims deep neural network accuracy without an empirical benchmark.
 */

import {
  type Landmark,
  type PoseCategoryType,
  classifyPose,
  extractJointAngles,
  normalizeLandmarks,
  detectBodyOrientation,
  LM,
} from "@/lib/camera/poseMatcher";
import { POSE_REFERENCE_DATASET } from "./referenceDataset";
import type {
  CameraFraming,
  ReferenceBodyOrientation,
} from "./schema";

export interface PoseSimilarityMatch {
  poseId: string;
  slug: string;
  name: string;
  category: PoseCategoryType;
  framing: CameraFraming;
  orientation: ReferenceBodyOrientation;
  similarityScore: number;     // 0..100
  angularSimilarity: number;    // 0..100
  positionSimilarity: number;   // 0..100
  matchReasons: string[];
}

export interface ReferenceSearchResult {
  queryClassification: ReturnType<typeof classifyPose>;
  matches: PoseSimilarityMatch[];
  isConfident: boolean;
  totalEvaluated: number;
  evaluationDisclaimer: string;
}

/**
 * Searches the 30-pose reference dataset for poses most geometrically similar
 * to the detected user body landmarks.
 */
export function searchSimilarReferencePoses(
  detected: Landmark[],
  limit = 5
): ReferenceSearchResult {
  const classification = classifyPose(detected);

  const emptyResult: ReferenceSearchResult = {
    queryClassification: classification,
    matches: [],
    isConfident: false,
    totalEvaluated: 0,
    evaluationDisclaimer: "Geometric heuristic ranking calibrated against canonical 30-pose dataset v1.0.0. Not a deep neural network predictor.",
  };

  if (!detected || detected.length < 25 || classification.isInsufficientData) {
    return emptyResult;
  }

  const detectedAngles = extractJointAngles(detected, 0.4);
  const normDetected = normalizeLandmarks(detected);
  const orientationData = detectBodyOrientation(detected);

  const matches: PoseSimilarityMatch[] = [];

  for (const record of POSE_REFERENCE_DATASET) {
    let angleScoreSum = 0;
    let angleJointsEvaluated = 0;
    const matchReasons: string[] = [];

    // 1. Joint Angle Comparison
    for (const jointKey of record.requiredJoints) {
      const userAngle = detectedAngles[jointKey];
      const targetAngle = record.targetJointAngles[jointKey];

      if (userAngle !== null && targetAngle !== null && targetAngle !== undefined) {
        const diff = Math.abs(userAngle - targetAngle);
        // 0° diff = 100, 45° diff = 0
        const jointScore = Math.max(0, 100 - diff * 2.22);
        angleScoreSum += jointScore;
        angleJointsEvaluated++;
      }
    }

    const angularSimilarity = angleJointsEvaluated > 0
      ? Math.round(angleScoreSum / angleJointsEvaluated)
      : 50;

    // 2. Normalized Position Comparison across key anchors
    let distSum = 0;
    let distPoints = 0;
    const checkIndices = [LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, LM.LEFT_WRIST, LM.RIGHT_WRIST, LM.LEFT_HIP, LM.RIGHT_HIP];

    for (const idx of checkIndices) {
      const d = normDetected[idx];
      const r = record.normalizedLandmarks[idx];
      if (d && r && (d.visibility ?? 1) >= 0.4 && (r.visibility ?? 1) >= 0.4 && (r.x !== 0 || r.y !== 0)) {
        distSum += Math.hypot(d.x - r.x, d.y - r.y);
        distPoints++;
      }
    }

    const avgDist = distPoints > 0 ? distSum / distPoints : 0.5;
    const positionSimilarity = Math.round(Math.max(0, Math.min(100, 100 - avgDist * 140)));

    // 3. Composite Similarity with metadata affinity
    let bonus = 0;
    if (record.category === classification.type) {
      bonus += 10;
      matchReasons.push(`Category match: ${record.category}`);
    }

    if (record.orientation === orientationData.orientation) {
      bonus += 5;
      matchReasons.push(`Orientation match: ${record.orientation}`);
    }

    if (angularSimilarity >= 75) {
      matchReasons.push("Strong joint angle alignment");
    }

    const compositeScore = Math.min(
      100,
      Math.max(0, Math.round(angularSimilarity * 0.60 + positionSimilarity * 0.30 + bonus))
    );

    matches.push({
      poseId: record.poseId,
      slug: record.slug,
      name: record.name,
      category: record.category,
      framing: record.framing,
      orientation: record.orientation,
      similarityScore: compositeScore,
      angularSimilarity,
      positionSimilarity,
      matchReasons,
    });
  }

  // Sort descending by calculated similarity
  matches.sort((a, b) => b.similarityScore - a.similarityScore);
  const topMatches = matches.slice(0, limit);

  return {
    queryClassification: classification,
    matches: topMatches,
    isConfident: topMatches.length > 0 && topMatches[0].similarityScore >= 60,
    totalEvaluated: POSE_REFERENCE_DATASET.length,
    evaluationDisclaimer: "Geometric heuristic ranking calibrated against canonical 30-pose dataset v1.0.0. Not a deep neural network predictor.",
  };
}
