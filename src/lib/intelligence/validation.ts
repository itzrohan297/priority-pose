/**
 * validation.ts — Automated Dataset Validation Suite
 *
 * Verifies data integrity across the 30-pose reference dataset:
 * - Duplicate pose IDs or slugs
 * - Missing or invalid landmark coordinates (NaN, infinite, out of bounds)
 * - Confidence bounds [0, 1]
 * - Orientation metadata anatomical consistency
 * - Joint coverage & required landmarks
 * - Provenance and licensing integrity
 */

import { LM } from "@/lib/camera/poseMatcher";
import type { PoseReferenceRecord } from "./schema";
import { validateImageProvenance } from "./extraction";

export interface DatasetValidationReport {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  stats: {
    total: number;
    syntheticCanonical: number;
    syntheticTemplate: number;
    extractedImage: number;
    reviewedGroundTruth: number;
    averageQualityScore: number;
    categories: Record<string, number>;
  };
}

export function validateReferenceDataset(records: PoseReferenceRecord[]): DatasetValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();

  const stats = {
    total: records.length,
    syntheticCanonical: 0,
    syntheticTemplate: 0,
    extractedImage: 0,
    reviewedGroundTruth: 0,
    averageQualityScore: 0,
    categories: {} as Record<string, number>,
  };

  let totalQuality = 0;

  for (let rIdx = 0; rIdx < records.length; rIdx++) {
    const record = records[rIdx];
    const prefix = `[Record #${rIdx + 1} (${record.poseId || "unknown"})]`;

    // 1. ID & Slug Uniqueness
    if (!record.poseId) {
      errors.push(`${prefix} Missing poseId`);
    } else if (seenIds.has(record.poseId)) {
      errors.push(`${prefix} Duplicate poseId detected: '${record.poseId}'`);
    } else {
      seenIds.add(record.poseId);
    }

    if (!record.slug) {
      errors.push(`${prefix} Missing slug`);
    } else if (seenSlugs.has(record.slug)) {
      errors.push(`${prefix} Duplicate slug detected: '${record.slug}'`);
    } else {
      seenSlugs.add(record.slug);
    }

    // 2. Landmark Count & Integrity
    if (!record.landmarks || record.landmarks.length !== 33) {
      errors.push(`${prefix} Must have exactly 33 landmarks, found ${record.landmarks?.length ?? 0}`);
    } else {
      for (let i = 0; i < 33; i++) {
        const lm = record.landmarks[i];
        if (!lm) {
          errors.push(`${prefix} Landmark at slot [${i}] is undefined`);
          continue;
        }

        if (typeof lm.x !== "number" || isNaN(lm.x) || !isFinite(lm.x)) {
          errors.push(`${prefix} Landmark [${i}].x is not a finite number`);
        }
        if (typeof lm.y !== "number" || isNaN(lm.y) || !isFinite(lm.y)) {
          errors.push(`${prefix} Landmark [${i}].y is not a finite number`);
        }

        // Available landmarks should reside within normalized [0, 1] frame
        if ((lm.visibility ?? 0) > 0) {
          if (lm.x < 0 || lm.x > 1) {
            warnings.push(`${prefix} Landmark [${i}].x (${lm.x}) is outside normal [0, 1] frame`);
          }
          if (lm.y < 0 || lm.y > 1) {
            warnings.push(`${prefix} Landmark [${i}].y (${lm.y}) is outside normal [0, 1] frame`);
          }
        }

        if (lm.visibility !== undefined && (lm.visibility < 0 || lm.visibility > 1)) {
          errors.push(`${prefix} Landmark [${i}].visibility (${lm.visibility}) is outside [0, 1]`);
        }
      }
    }

    // 3. Joint Coverage & Required Landmarks
    if (!record.requiredLandmarks || record.requiredLandmarks.length === 0) {
      errors.push(`${prefix} requiredLandmarks array cannot be empty`);
    } else {
      for (const reqIdx of record.requiredLandmarks) {
        if (reqIdx < 0 || reqIdx > 32) {
          errors.push(`${prefix} requiredLandmark index ${reqIdx} is out of bounds [0..32]`);
        } else {
          const reqLm = record.landmarks?.[reqIdx];
          if (!reqLm || (reqLm.visibility ?? 0) <= 0) {
            errors.push(`${prefix} requiredLandmark [${reqIdx}] is marked unavailable or has 0 visibility in landmarks array`);
          }
        }
      }
    }

    if (!record.requiredJoints || record.requiredJoints.length === 0) {
      errors.push(`${prefix} requiredJoints array cannot be empty`);
    }

    // 4. Orientation Consistency Check
    if (record.landmarks && record.landmarks.length === 33) {
      const ls = record.landmarks[LM.LEFT_SHOULDER];
      const rs = record.landmarks[LM.RIGHT_SHOULDER];
      const lh = record.landmarks[LM.LEFT_HIP];
      const rh = record.landmarks[LM.RIGHT_HIP];

      if (ls && rs && lh && rh && (ls.visibility ?? 0) > 0 && (rs.visibility ?? 0) > 0) {
        const shoulderWidth = Math.hypot(ls.x - rs.x, ls.y - rs.y);
        const torsoHeight = Math.max(0.08, Math.abs(((lh.y + rh.y) / 2) - ((ls.y + rs.y) / 2)));
        const ratio = shoulderWidth / torsoHeight;

        // Front facing should have reasonable shoulder width
        if (record.orientation === "front" && ratio < 0.35) {
          warnings.push(`${prefix} Stated orientation is 'front' but shoulder width ratio (${ratio.toFixed(2)}) suggests compressed profile`);
        }
      }
    }

    // 5. Metadata & Confidence
    const meta = record.metadata;
    if (!meta) {
      errors.push(`${prefix} Missing metadata object`);
    } else {
      if (meta.qualityScore < 0 || meta.qualityScore > 1) {
        errors.push(`${prefix} metadata.qualityScore (${meta.qualityScore}) outside [0, 1]`);
      }
      if (meta.landmarkConfidence < 0 || meta.landmarkConfidence > 1) {
        errors.push(`${prefix} metadata.landmarkConfidence (${meta.landmarkConfidence}) outside [0, 1]`);
      }

      if (meta.imageProvenance) {
        const provCheck = validateImageProvenance(meta.imageProvenance);
        if (!provCheck.allowed) {
          errors.push(`${prefix} imageProvenance violation: ${provCheck.reason}`);
        }
      }
      totalQuality += meta.qualityScore;
    }

    // 6. Provenance tallying
    switch (record.provenance) {
      case "synthetic-canonical":
        stats.syntheticCanonical++;
        break;
      case "synthetic-template":
        stats.syntheticTemplate++;
        break;
      case "extracted-image":
        stats.extractedImage++;
        break;
      case "reviewed-ground-truth":
        stats.reviewedGroundTruth++;
        break;
      default:
        errors.push(`${prefix} Unknown provenance: '${record.provenance}'`);
    }

    // Category distribution
    stats.categories[record.category] = (stats.categories[record.category] || 0) + 1;
  }

  stats.averageQualityScore = records.length > 0
    ? Math.round((totalQuality / records.length) * 100) / 100
    : 0;

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    stats,
  };
}
