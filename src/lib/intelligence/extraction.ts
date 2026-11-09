/**
 * extraction.ts — Controlled Reference Landmark Extraction Pipeline
 *
 * Implements a strict, audited workflow for extracting reference pose landmarks
 * from authorized or consented images using MediaPipe.
 *
 * Guarantees:
 * 1. Strict licensing checks (prohibits scraping social media or assuming unverified redistribution).
 * 2. Anatomical sanity and landmark confidence validation.
 * 3. Manual review, landmark override, and provenance auditing before promotion to ground-truth.
 */

import {
  LM,
  type Landmark,
  type JointAngleSet,
  type PoseCategoryType,
  normalizeLandmarks,
  extractJointAngles,
  detectBodyOrientation,
} from "@/lib/camera/poseMatcher";
import type {
  PoseReferenceRecord,
  ReferenceProvenance,
  ReferenceBodyOrientation,
  CameraFraming,
  CameraAngleType,
  ReferenceImageProvenance,
} from "./schema";
import { REFERENCE_DATASET_VERSION } from "./referenceDataset";

// ── 1. Licensing & Legal Provenance Validation ─────────────────────────────────

const PROHIBITED_SOURCE_PATTERNS = [
  /instagram\.com/i,
  /tiktok\.com/i,
  /pinterest\.com/i,
  /facebook\.com/i,
  /twitter\.com/i,
  /x\.com/i,
  /threads\.net/i,
  /reddit\.com/i,
];

const ACCEPTED_LICENSES = new Set([
  "open-source-cc0",
  "consented-user",
  "proprietary-authorized",
  "synthetic-canonical",
]);

export function validateImageProvenance(provenance: ReferenceImageProvenance): {
  allowed: boolean;
  reason?: string;
} {
  if (provenance.imageUri) {
    for (const pattern of PROHIBITED_SOURCE_PATTERNS) {
      if (pattern.test(provenance.imageUri)) {
        return {
          allowed: false,
          reason: "Social media scraping is strictly prohibited. Image source violates policy.",
        };
      }
    }
  }

  if (!ACCEPTED_LICENSES.has(provenance.license)) {
    return {
      allowed: false,
      reason: `License '${provenance.license}' is not authorized. Must be CC0, consented-user, or authorized proprietary photography.`,
    };
  }

  if (provenance.license === "consented-user" && !provenance.consentConfirmed) {
    return {
      allowed: false,
      reason: "User consent must be explicitly confirmed for biometric pose landmark extraction.",
    };
  }

  return { allowed: true };
}

// ── 2. Landmark Quality & Anatomical Plausibility Validation ───────────────────

export interface LandmarkValidationResult {
  isValid: boolean;
  issues: string[];
  qualityScore: number;
  confidence: number;
}

export function validateExtractedLandmarks(
  rawLandmarks: Landmark[],
  framing: CameraFraming = "full-body"
): LandmarkValidationResult {
  const issues: string[] = [];

  if (!rawLandmarks || rawLandmarks.length !== 33) {
    return {
      isValid: false,
      issues: [`Expected 33 landmark points, received ${rawLandmarks?.length ?? 0}`],
      qualityScore: 0,
      confidence: 0,
    };
  }

  // Check valid coordinate ranges
  let invalidCoords = 0;
  let totalConfidence = 0;
  for (let i = 0; i < 33; i++) {
    const lm = rawLandmarks[i];
    if (typeof lm.x !== "number" || isNaN(lm.x) || typeof lm.y !== "number" || isNaN(lm.y)) {
      invalidCoords++;
    }
    totalConfidence += lm.visibility ?? 1;
  }

  if (invalidCoords > 0) {
    issues.push(`${invalidCoords} landmarks have invalid non-numeric or NaN coordinates`);
  }

  const avgConfidence = totalConfidence / 33;

  const ls = rawLandmarks[LM.LEFT_SHOULDER];
  const rs = rawLandmarks[LM.RIGHT_SHOULDER];
  const lh = rawLandmarks[LM.LEFT_HIP];
  const rh = rawLandmarks[LM.RIGHT_HIP];
  const nose = rawLandmarks[LM.NOSE];

  // Core anchors check
  if (!ls || !rs || (ls.visibility ?? 0) < 0.35 || (rs.visibility ?? 0) < 0.35) {
    issues.push("Both shoulders must be clearly visible for reference extraction");
  }

  if (!lh || !rh || (lh.visibility ?? 0) < 0.3 || (rh.visibility ?? 0) < 0.3) {
    issues.push("Hips must be detected for torso-normalization baseline");
  }

  // Anatomical hierarchy check (head above shoulders, shoulders above hips)
  if (nose && ls && rs && lh && rh) {
    const midShoulderY = (ls.y + rs.y) / 2;
    const midHipY = (lh.y + rh.y) / 2;

    if (nose.y > midShoulderY) {
      issues.push("Anatomical anomaly: Head/nose is positioned below shoulder level");
    }

    if (midShoulderY > midHipY) {
      issues.push("Anatomical anomaly: Shoulders are positioned below hip level (inverted body)");
    }

    const torsoHeight = Math.abs(midHipY - midShoulderY);
    if (torsoHeight < 0.08) {
      issues.push("Torso height is too small (< 0.08 of frame) for stable reference normalization");
    }
  }

  // Framing-specific checks
  if (framing === "full-body") {
    const lk = rawLandmarks[LM.LEFT_KNEE];
    const rk = rawLandmarks[LM.RIGHT_KNEE];
    const la = rawLandmarks[LM.LEFT_ANKLE];
    const ra = rawLandmarks[LM.RIGHT_ANKLE];

    const hasKnees = (lk?.visibility ?? 0) >= 0.35 || (rk?.visibility ?? 0) >= 0.35;
    const hasAnkles = (la?.visibility ?? 0) >= 0.3 || (ra?.visibility ?? 0) >= 0.3;

    if (!hasKnees) {
      issues.push("Full-body reference requires knees to be visible");
    }
    if (!hasAnkles) {
      issues.push("Full-body reference requires feet/ankles to be visible");
    }
  }

  const isValid = issues.length === 0;
  const qualityScore = isValid
    ? Math.max(0.6, Math.min(0.99, avgConfidence * (1 - issues.length * 0.15)))
    : 0;

  return {
    isValid,
    issues,
    qualityScore: Math.round(qualityScore * 100) / 100,
    confidence: Math.round(avgConfidence * 100) / 100,
  };
}

// ── 3. Controlled Extraction Entry Point ───────────────────────────────────────

export interface PoseExtractionDraftRequest {
  poseId: string;
  slug: string;
  name: string;
  category: PoseCategoryType;
  framing: CameraFraming;
  cameraAngle: CameraAngleType;
  rawLandmarks: Landmark[];
  imageProvenance: ReferenceImageProvenance;
  requiredLandmarks?: number[];
  requiredJoints?: (keyof JointAngleSet)[];
  sourceNote?: string;
}

export function extractPoseReferenceFromLandmarks(
  request: PoseExtractionDraftRequest
): { success: true; record: PoseReferenceRecord } | { success: false; errors: string[] } {
  // 1. Provenance & license gate
  const provCheck = validateImageProvenance(request.imageProvenance);
  if (!provCheck.allowed) {
    return { success: false, errors: [provCheck.reason || "Unauthorized image source"] };
  }

  // 2. Landmark quality validation
  const valResult = validateExtractedLandmarks(request.rawLandmarks, request.framing);
  if (!valResult.isValid) {
    return { success: false, errors: valResult.issues };
  }

  // 3. Normalized vectors & joint angles
  const normalizedLandmarks = normalizeLandmarks(request.rawLandmarks);
  const targetJointAngles = extractJointAngles(request.rawLandmarks, 0.35);
  const orientationData = detectBodyOrientation(request.rawLandmarks);

  const defaultRequiredLandmarks = request.framing === "full-body"
    ? [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE, LM.LEFT_ANKLE, LM.RIGHT_ANKLE]
    : request.framing === "medium"
    ? [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP]
    : [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER];

  const defaultRequiredJoints: (keyof JointAngleSet)[] = request.framing === "full-body"
    ? ["leftShoulder", "rightShoulder", "leftHip", "rightHip", "leftKnee", "rightKnee", "spineAngle"]
    : ["leftShoulder", "rightShoulder", "spineAngle"];

  const record: PoseReferenceRecord = {
    poseId: request.poseId,
    slug: request.slug,
    name: request.name,
    category: request.category,
    framing: request.framing,
    cameraAngle: request.cameraAngle,
    orientation: orientationData.orientation as ReferenceBodyOrientation,
    landmarks: request.rawLandmarks,
    normalizedLandmarks,
    targetJointAngles,
    requiredLandmarks: request.requiredLandmarks ?? defaultRequiredLandmarks,
    optionalLandmarks: [LM.LEFT_WRIST, LM.RIGHT_WRIST],
    requiredJoints: request.requiredJoints ?? defaultRequiredJoints,
    provenance: "extracted-image",
    version: REFERENCE_DATASET_VERSION,
    metadata: {
      datasetVersion: REFERENCE_DATASET_VERSION,
      qualityScore: valResult.qualityScore,
      landmarkConfidence: valResult.confidence,
      sourceNote: request.sourceNote ?? "Extracted from authorized pose image using MediaPipe vision pipeline",
      authorReviewStatus: "draft", // Stays in draft until human review
      imageProvenance: request.imageProvenance,
      lastReviewedDate: new Date().toISOString().split("T")[0],
    },
  };

  return { success: true, record };
}

// ── 4. Manual Review & Override Workflow ──────────────────────────────────────

export interface PoseReviewSubmission {
  reviewerNotes: string;
  status: "approved" | "rejected";
  landmarkAdjustments?: Record<number, Partial<Landmark>>;
  overrideOrientation?: ReferenceBodyOrientation;
  overrideRequiredJoints?: (keyof JointAngleSet)[];
  overrideRequiredLandmarks?: number[];
}

export function reviewAndCorrectPoseReference(
  original: PoseReferenceRecord,
  review: PoseReviewSubmission
): PoseReferenceRecord {
  const updatedLandmarks = original.landmarks.map((lm, idx) => {
    const adj = review.landmarkAdjustments?.[idx];
    if (adj) {
      return {
        x: adj.x !== undefined ? adj.x : lm.x,
        y: adj.y !== undefined ? adj.y : lm.y,
        z: adj.z !== undefined ? adj.z : lm.z,
        visibility: adj.visibility !== undefined ? adj.visibility : lm.visibility,
      };
    }
    return lm;
  });

  const normalizedLandmarks = normalizeLandmarks(updatedLandmarks);
  const targetJointAngles = extractJointAngles(updatedLandmarks, 0.35);

  const provenance: ReferenceProvenance =
    review.status === "approved" ? "reviewed-ground-truth" : original.provenance;

  return {
    ...original,
    orientation: review.overrideOrientation ?? original.orientation,
    landmarks: updatedLandmarks,
    normalizedLandmarks,
    targetJointAngles,
    requiredLandmarks: review.overrideRequiredLandmarks ?? original.requiredLandmarks,
    requiredJoints: review.overrideRequiredJoints ?? original.requiredJoints,
    provenance,
    metadata: {
      ...original.metadata,
      authorReviewStatus: review.status === "approved" ? "approved" : "draft",
      sourceNote: `${original.metadata.sourceNote} | Review note: ${review.reviewerNotes}`,
      lastReviewedDate: new Date().toISOString().split("T")[0],
    },
  };
}
