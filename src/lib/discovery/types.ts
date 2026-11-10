/**
 * types.ts — Priority Pose Social Discovery & Creator Integrations
 *
 * Core domain types and interfaces for compliant social pose discovery,
 * official platform integrations (YouTube, Instagram, Pinterest),
 * creator submissions, and dataset safety.
 */

export type DiscoveryProviderId =
  | "youtube"
  | "instagram"
  | "pinterest"
  | "creator"
  | "curated";

export type DiscoveryPlatform =
  | "youtube"
  | "instagram"
  | "pinterest"
  | "community"
  | "curated";

export type DiscoveryContentType =
  | "tutorial"
  | "pose_reference"
  | "creator_showcase"
  | "behind_the_scenes";

export type DiscoveryLicenseType =
  | "standard-youtube"
  | "instagram-embed-terms"
  | "pinterest-developer-terms"
  | "cc0"
  | "cc-by"
  | "consented-user"
  | "commercial-rights-granted";

export interface DiscoveryCreator {
  name: string;
  handle?: string;
  channelId?: string;
  avatarUrl?: string;
  profileUrl?: string;
  verified?: boolean;
}

export interface DiscoveryAttribution {
  authorText: string;
  license: DiscoveryLicenseType;
  sourceUrl: string;
  disclaimer?: string;
  requiredNotice?: string;
  embedTermsCompliant: boolean;
}

export interface DiscoveryItem {
  id: string;
  title: string;
  description: string;
  platform: DiscoveryPlatform;
  providerId: DiscoveryProviderId;
  contentType: DiscoveryContentType;
  mediaUrl: string; // Thumbnail or preview image
  embedUrl?: string; // YouTube embed iframe URL or approved embed widget
  sourceUrl: string; // Canonical link to original content
  creator: DiscoveryCreator;
  attribution: DiscoveryAttribution;
  tags: string[];
  poseCategory?: string; // e.g., "standing", "sitting", "fashion", "portrait", "couple"
  relatedPoseSlug?: string; // e.g., "confident-standing-hands-in-pockets"
  duration?: string; // For video tutorials (e.g., "8:24")
  publishedAt?: string;
  stats?: {
    views?: number;
    likes?: number;
    saves?: number;
  };
}

export type ProviderStatusCode =
  | "configured"
  | "unconfigured"
  | "rate_limited"
  | "error"
  | "mock_mode";

export interface DiscoveryProviderStatus {
  providerId: DiscoveryProviderId;
  name: string;
  status: ProviderStatusCode;
  message: string;
  requiresAuth: boolean;
  authType?: "api_key" | "oauth2" | "creator_token" | "public_embed";
  quotaRemainingEstimated?: string;
  documentationUrl?: string;
}

export interface DiscoveryQuery {
  q?: string;
  category?: string; // Pose category (e.g. standing, sitting, fashion)
  style?: string; // Photography style (e.g. editorial, street, studio)
  platform?: DiscoveryPlatform | "all";
  contentType?: DiscoveryContentType | "all";
  limit?: number;
  page?: number;
}

export interface DiscoverySearchResult {
  items: DiscoveryItem[];
  total: number;
  providers: DiscoveryProviderStatus[];
  cached?: boolean;
  query: DiscoveryQuery;
}

// ── Creator Submission Types ──────────────────────────────────────────────────

export type ModerationStatus = "pending_review" | "approved" | "rejected";

export interface CreatorSubmission {
  id: string;
  creatorName: string;
  creatorHandle?: string;
  creatorEmail?: string;
  title: string;
  description: string;
  contentUrl: string; // Original portfolio/social post URL
  mediaUrl: string; // Image or video media link
  poseCategory: string;
  suggestedPoseSlug?: string;
  consentConfirmed: boolean; // Must declare copyright ownership & consent
  modelReleaseConfirmed: boolean; // Must confirm model release for recognizable persons
  license: "cc0" | "cc-by" | "consented-user" | "commercial-rights-granted";
  attributionRequirements?: string;
  moderationStatus: ModerationStatus;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
}

export interface CreatorSubmissionInput {
  creatorName: string;
  creatorHandle?: string;
  creatorEmail?: string;
  title: string;
  description: string;
  contentUrl: string;
  mediaUrl: string;
  poseCategory: string;
  suggestedPoseSlug?: string;
  consentConfirmed: boolean;
  modelReleaseConfirmed: boolean;
  license: "cc0" | "cc-by" | "consented-user" | "commercial-rights-granted";
  attributionRequirements?: string;
}

// ── Provider Contract ────────────────────────────────────────────────────────

export interface IDiscoveryProvider {
  readonly id: DiscoveryProviderId;
  readonly name: string;
  getStatus(): Promise<DiscoveryProviderStatus> | DiscoveryProviderStatus;
  search(query: DiscoveryQuery): Promise<DiscoveryItem[]>;
}
