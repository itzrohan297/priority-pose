/**
 * datasetSafety.ts — Biometric & Dataset Safety Gate
 *
 * Implements strict legal, copyright, and anatomical verification barriers
 * preventing automatic or unvetted promotion of social media or creator content
 * into Priority Pose's reference landmark dataset (Phase 7 ground truth).
 *
 * Strict Invariants:
 * 1. Zero social media scraping: Content from Instagram, TikTok, Pinterest, etc.
 *    can NEVER be ingested as reference landmark ground truth.
 * 2. Explicit consent & model release: Recognized human subjects must have
 *    signed consent.
 * 3. Manual anatomical review: An authorized reviewer must inspect the landmark
 *    fidelity before any candidate can be promoted.
 */

import type { DiscoveryItem, CreatorSubmission } from "./types";
import { validateImageProvenance } from "@/lib/intelligence/extraction";
import type { ReferenceImageProvenance } from "@/lib/intelligence/schema";

const PROHIBITED_ORIGINS = [
  /instagram\.com/i,
  /tiktok\.com/i,
  /pinterest\.com/i,
  /facebook\.com/i,
  /twitter\.com/i,
  /x\.com/i,
  /threads\.net/i,
  /reddit\.com/i,
  /youtube\.com/i, // YouTube video frames are copyright of creator; cannot be auto-ingested without raw model release
  /youtu\.be/i,
];

export interface DatasetCandidateEvaluation {
  eligibleForDatasetConsideration: boolean;
  violations: string[];
  requiredActions: string[];
  provenanceCheck: {
    allowed: boolean;
    reason?: string;
  };
}

export function evaluateSocialContentForDatasetCandidate(
  item: DiscoveryItem | CreatorSubmission
): DatasetCandidateEvaluation {
  const violations: string[] = [];
  const requiredActions: string[] = [];

  // Determine URLs to check
  const contentUrl = "contentUrl" in item ? item.contentUrl : item.sourceUrl;
  const mediaUrl = item.mediaUrl;

  // 1. Prohibited Origin Check
  for (const pattern of PROHIBITED_ORIGINS) {
    if (pattern.test(contentUrl) || pattern.test(mediaUrl)) {
      violations.push(
        `Source URL matches prohibited platform pattern (${pattern.source}). Social media imagery cannot be converted into reference landmark data.`
      );
    }
  }

  // 2. License Check
  const license =
    "consentConfirmed" in item
      ? item.license
      : item.attribution?.license ?? "";
  const validLicenses = ["cc0", "cc-by", "consented-user", "commercial-rights-granted"];
  if (!validLicenses.includes(license)) {
    violations.push(
      `License '${license}' is not permitted for biometric reference modeling. Must be CC0, CC-BY, or explicit consented creator agreement.`
    );
  }

  // 3. Creator Submission Specifics
  if ("consentConfirmed" in item) {
    if (!item.consentConfirmed) {
      violations.push("Creator ownership and consent declaration has not been confirmed.");
    }
    if (!item.modelReleaseConfirmed) {
      violations.push("Model release agreement for recognizable persons has not been confirmed.");
    }
    if (item.moderationStatus !== "approved") {
      violations.push(`Submission is currently in '${item.moderationStatus}' status and has not passed community moderation.`);
    }
  } else {
    // For general discovery items from platforms
    violations.push(
      "Platform discovery items cannot be directly ingested. Creator must submit via the verified creator submission pipeline with signed consent."
    );
  }

  // 4. Map to Phase 7 ReferenceImageProvenance check
  const provMapLicense =
    license === "cc0"
      ? "open-source-cc0"
      : license === "consented-user" || license === "commercial-rights-granted"
      ? "consented-user"
      : "proprietary-authorized";

  const provenanceCheck = validateImageProvenance({
    imageUri: contentUrl,
    license: provMapLicense as ReferenceImageProvenance["license"],
    consentConfirmed: "consentConfirmed" in item ? item.consentConfirmed : false,
    attribution: "creatorName" in item ? item.creatorName : item.creator?.name || "Unknown",
    verificationStatus:
      "consentConfirmed" in item && item.consentConfirmed ? "verified" : "unverified",
  });

  if (!provenanceCheck.allowed && provenanceCheck.reason) {
    violations.push(`Extraction provenance check failed: ${provenanceCheck.reason}`);
  }

  // Actions needed if someone wants to promote
  if (violations.length > 0) {
    requiredActions.push("Obtain verifiable commercial model release form");
    requiredActions.push("Verify original copyright ownership with creator identity");
    requiredActions.push("Perform manual 33-landmark anatomical inspection via Phase 7 review pipeline");
  }

  return {
    eligibleForDatasetConsideration: violations.length === 0,
    violations,
    requiredActions,
    provenanceCheck,
  };
}

export interface DatasetPromotionAudit {
  reviewerId: string;
  notes: string;
  anatomicalIntegrityConfirmed: boolean;
}

export function promoteToDatasetCandidate(
  submission: CreatorSubmission,
  audit: DatasetPromotionAudit
): {
  success: boolean;
  error?: string;
  datasetCandidateId?: string;
} {
  const evaluation = evaluateSocialContentForDatasetCandidate(submission);

  if (!evaluation.eligibleForDatasetConsideration) {
    return {
      success: false,
      error: `Safety check rejected promotion: ${evaluation.violations.join("; ")}`,
    };
  }

  if (!audit.anatomicalIntegrityConfirmed) {
    return {
      success: false,
      error: "Manual anatomical integrity inspection must be confirmed by reviewer before promotion.",
    };
  }

  if (!audit.reviewerId || audit.reviewerId.trim().length === 0) {
    return {
      success: false,
      error: "Reviewer ID is required for audit trail.",
    };
  }

  return {
    success: true,
    datasetCandidateId: `candidate_${submission.id}_${Date.now()}`,
  };
}
