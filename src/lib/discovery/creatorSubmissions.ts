/**
 * creatorSubmissions.ts — Creator Submission & Community Moderation Pipeline
 *
 * Implements a strict, consent-gated submission pipeline where photographers
 * and creators can share their original work with attribution.
 *
 * Content is moderated into 'pending_review', 'approved', or 'rejected'.
 * Only 'approved' submissions appear in the public discovery feed.
 */

import { z } from "zod";
import type {
  CreatorSubmission,
  CreatorSubmissionInput,
  DiscoveryItem,
} from "./types";
import { validateSafeExternalUrl } from "./safeUrl";

// ── Zod Validation Schema ─────────────────────────────────────────────────────

export const creatorSubmissionSchema = z.object({
  creatorName: z
    .string()
    .trim()
    .min(2, "Creator name must be at least 2 characters")
    .max(100, "Creator name cannot exceed 100 characters"),
  creatorHandle: z
    .string()
    .trim()
    .max(50, "Handle cannot exceed 50 characters")
    .optional(),
  creatorEmail: z
    .string()
    .trim()
    .email("Please provide a valid contact email")
    .optional(),
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(120, "Title cannot exceed 120 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(600, "Description cannot exceed 600 characters"),
  contentUrl: z
    .string()
    .trim()
    .min(1, "Original content URL is required")
    .refine((url) => validateSafeExternalUrl(url).isValid, {
      message: "Content URL must be a valid, public HTTP/HTTPS URL",
    }),
  mediaUrl: z
    .string()
    .trim()
    .min(1, "Media asset URL is required")
    .refine((url) => validateSafeExternalUrl(url).isValid, {
      message: "Media URL must be a valid, public HTTP/HTTPS image URL",
    }),
  poseCategory: z
    .string()
    .trim()
    .min(1, "Pose category is required"),
  suggestedPoseSlug: z
    .string()
    .trim()
    .optional(),
  consentConfirmed: z.literal(true, {
    errorMap: () => ({
      message: "You must confirm you are the copyright holder or authorized to license this work",
    }),
  }),
  modelReleaseConfirmed: z.literal(true, {
    errorMap: () => ({
      message: "You must confirm recognizable individuals in the photograph provided model consent",
    }),
  }),
  license: z.enum(["cc0", "cc-by", "consented-user", "commercial-rights-granted"], {
    errorMap: () => ({
      message: "Must select a valid license (CC0, CC-BY, Consented User, or Commercial Rights)",
    }),
  }),
  attributionRequirements: z
    .string()
    .trim()
    .max(200, "Attribution requirements cannot exceed 200 characters")
    .optional(),
});

// ── In-Memory Submission Store ────────────────────────────────────────────────

// Pre-seeded approved creator community showcases for out-of-the-box demonstration
const INITIAL_APPROVED_SUBMISSIONS: CreatorSubmission[] = [
  {
    id: "sub_cr_001",
    creatorName: "Aarav Sharma",
    creatorHandle: "@aarav_portraits",
    creatorEmail: "aarav@example.com",
    title: "Golden Hour Classic Contrapposto Stance",
    description: "Natural outdoor portrait emphasizing relaxed shoulder drop and weight shifted to the rear hip.",
    contentUrl: "https://unsplash.com/@aaravsharma",
    mediaUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
    poseCategory: "standing",
    suggestedPoseSlug: "classic-contrapposto",
    consentConfirmed: true,
    modelReleaseConfirmed: true,
    license: "cc-by",
    attributionRequirements: "Photo by Aarav Sharma on Unsplash",
    moderationStatus: "approved",
    submittedAt: "2026-11-01T10:00:00.000Z",
    reviewedAt: "2026-11-01T11:00:00.000Z",
    reviewedBy: "mod_priority_pose",
  },
  {
    id: "sub_cr_002",
    creatorName: "Priya Menon",
    creatorHandle: "@priya_editorial",
    creatorEmail: "priya@example.com",
    title: "Executive Perch: High Contrast Studio Portrait",
    description: "Corporate headshot variation with slight forward tilt and natural hands resting on knee.",
    contentUrl: "https://unsplash.com/@priyamenon",
    mediaUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80",
    poseCategory: "sitting",
    suggestedPoseSlug: "executive-chair-portrait",
    consentConfirmed: true,
    modelReleaseConfirmed: true,
    license: "consented-user",
    attributionRequirements: "Photo by Priya Menon with creator consent",
    moderationStatus: "approved",
    submittedAt: "2026-11-02T14:30:00.000Z",
    reviewedAt: "2026-11-02T15:00:00.000Z",
    reviewedBy: "mod_priority_pose",
  },
  {
    id: "sub_cr_003",
    creatorName: "Devansh Kapur",
    creatorHandle: "@devansh_fashion",
    creatorEmail: "devansh@example.com",
    title: "Dynamic Street Stride: Three-Quarter Turn",
    description: "Candid city fashion walk. Mid-stride dynamics captured at 1/1000s shutter speed.",
    contentUrl: "https://unsplash.com/@devanshkapur",
    mediaUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80",
    poseCategory: "walking",
    suggestedPoseSlug: "mid-stride-candid",
    consentConfirmed: true,
    modelReleaseConfirmed: true,
    license: "cc0",
    attributionRequirements: "Public domain dedication by Devansh Kapur",
    moderationStatus: "approved",
    submittedAt: "2026-11-03T09:15:00.000Z",
    reviewedAt: "2026-11-03T10:00:00.000Z",
    reviewedBy: "mod_priority_pose",
  },
  {
    id: "sub_cr_004",
    creatorName: "Ananya Roy",
    creatorHandle: "@ananya_captures",
    creatorEmail: "ananya@example.com",
    title: "Minimalist Wall Lean Portrait",
    description: "Casual 15-degree spine tilt against textured concrete with soft sidelight.",
    contentUrl: "https://unsplash.com/@ananyaroy",
    mediaUrl: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80",
    poseCategory: "leaning",
    suggestedPoseSlug: "leaning-against-wall",
    consentConfirmed: true,
    modelReleaseConfirmed: true,
    license: "cc-by",
    attributionRequirements: "Photo by Ananya Roy / CC BY 4.0",
    moderationStatus: "approved",
    submittedAt: "2026-11-04T16:20:00.000Z",
    reviewedAt: "2026-11-04T17:00:00.000Z",
    reviewedBy: "mod_priority_pose",
  },
];

class CreatorSubmissionsStore {
  private submissions: Map<string, CreatorSubmission> = new Map();

  constructor() {
    this.reset();
  }

  reset(): void {
    this.submissions.clear();
    for (const sub of INITIAL_APPROVED_SUBMISSIONS) {
      this.submissions.set(sub.id, { ...sub });
    }
  }

  submit(input: CreatorSubmissionInput): { success: boolean; submission?: CreatorSubmission; error?: string } {
    const parseResult = creatorSubmissionSchema.safeParse(input);
    if (!parseResult.success) {
      const firstError = parseResult.error.errors[0]?.message || "Invalid submission parameters";
      return { success: false, error: firstError };
    }

    const id = `sub_cr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const submission: CreatorSubmission = {
      ...parseResult.data,
      id,
      moderationStatus: "pending_review",
      submittedAt: new Date().toISOString(),
    };

    this.submissions.set(id, submission);
    return { success: true, submission };
  }

  getById(id: string): CreatorSubmission | null {
    return this.submissions.get(id) ?? null;
  }

  getAll(): CreatorSubmission[] {
    return Array.from(this.submissions.values()).sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  }

  getPending(): CreatorSubmission[] {
    return this.getAll().filter((s) => s.moderationStatus === "pending_review");
  }

  getApproved(category?: string): CreatorSubmission[] {
    return this.getAll().filter(
      (s) =>
        s.moderationStatus === "approved" &&
        (!category || category === "all" || s.poseCategory.toLowerCase() === category.toLowerCase())
    );
  }

  reviewSubmission(
    id: string,
    action: "approve" | "reject",
    reviewerId: string,
    reason?: string
  ): { success: boolean; submission?: CreatorSubmission; error?: string } {
    const submission = this.submissions.get(id);
    if (!submission) {
      return { success: false, error: `Submission with ID '${id}' not found` };
    }

    if (!reviewerId || reviewerId.trim().length === 0) {
      return { success: false, error: "Reviewer ID is required" };
    }

    submission.moderationStatus = action === "approve" ? "approved" : "rejected";
    submission.reviewedAt = new Date().toISOString();
    submission.reviewedBy = reviewerId;
    if (action === "reject" && reason) {
      submission.rejectionReason = reason;
    }

    this.submissions.set(id, submission);
    return { success: true, submission };
  }

  toDiscoveryItem(sub: CreatorSubmission): DiscoveryItem {
    return {
      id: sub.id,
      title: sub.title,
      description: sub.description,
      platform: "community",
      providerId: "creator",
      contentType: "creator_showcase",
      mediaUrl: sub.mediaUrl,
      sourceUrl: sub.contentUrl,
      creator: {
        name: sub.creatorName,
        handle: sub.creatorHandle,
        profileUrl: sub.contentUrl,
        verified: true,
      },
      attribution: {
        authorText: sub.attributionRequirements || `Photograph by ${sub.creatorName}`,
        license: sub.license,
        sourceUrl: sub.contentUrl,
        disclaimer: "Content submitted with creator declaration and consent release.",
        embedTermsCompliant: true,
      },
      tags: [sub.poseCategory, sub.suggestedPoseSlug || "", "creator-community"].filter(Boolean),
      poseCategory: sub.poseCategory,
      relatedPoseSlug: sub.suggestedPoseSlug,
      publishedAt: sub.submittedAt,
    };
  }
}

export const creatorStore = new CreatorSubmissionsStore();
