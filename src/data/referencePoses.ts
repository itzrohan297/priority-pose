/**
 * referencePoses.ts — Canonical Reference Landmark Datasets
 *
 * Provides standardized 33-point MediaPipe BlazePose landmark vectors
 * for reference pose archetypes. Used for Camera Studio pose matching,
 * reference silhouette overlays, and pose intelligence training pipelines.
 */

import type { Landmark } from "@/lib/camera/poseMatcher";
import {
  REF_STANDING_CONFIDENT,
  REF_STANDING_CROSSED,
  REF_HAND_ON_HIP,
  REF_SITTING_RELAXED,
  REF_WALKING_DYNAMIC,
  REF_LEANING_WALL,
  REF_SIDE_PROFILE_STANDING,
  REF_THREE_QUARTER_STANDING,
  getReferenceRecordForPose,
  getAllReferenceRecords,
  POSE_REFERENCE_DATASET,
} from "@/lib/intelligence/referenceDataset";

export {
  REF_STANDING_CONFIDENT,
  REF_STANDING_CROSSED,
  REF_HAND_ON_HIP,
  REF_SITTING_RELAXED,
  REF_WALKING_DYNAMIC,
  REF_LEANING_WALL,
  REF_SIDE_PROFILE_STANDING,
  REF_THREE_QUARTER_STANDING,
  getReferenceRecordForPose,
  getAllReferenceRecords,
  POSE_REFERENCE_DATASET,
};

/**
 * Map a pose slug, ID, or category to its best-fit reference landmark set.
 * Checks the exact 30-pose versioned reference dataset first, then falls back
 * to archetype skeletons for generic category queries.
 */
export function getReferenceLandmarksForPose(slugOrCategory: string): Landmark[] {
  const directMatch = getReferenceRecordForPose(slugOrCategory);
  if (directMatch) {
    return directMatch.landmarks;
  }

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
