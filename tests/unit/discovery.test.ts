import { describe, it, expect, beforeEach, vi } from "vitest";
import { validateSafeExternalUrl } from "@/lib/discovery/safeUrl";
import { discoveryCache, submissionRateLimiter } from "@/lib/discovery/cache";
import {
  evaluateSocialContentForDatasetCandidate,
  promoteToDatasetCandidate,
} from "@/lib/discovery/datasetSafety";
import {
  creatorStore,
  creatorSubmissionSchema,
} from "@/lib/discovery/creatorSubmissions";
import { YouTubeProvider, CURATED_YOUTUBE_TUTORIALS } from "@/lib/discovery/providers/youtubeProvider";
import { InstagramProvider, CURATED_INSTAGRAM_POSTS } from "@/lib/discovery/providers/instagramProvider";
import { PinterestProvider, CURATED_PINTEREST_PINS } from "@/lib/discovery/providers/pinterestProvider";
import { DiscoveryRegistry } from "@/lib/discovery/registry";
import type { DiscoveryQuery } from "@/lib/discovery/types";

describe("Phase 8 — Social Discovery & Creator Integrations", () => {
  beforeEach(() => {
    discoveryCache.clear();
    submissionRateLimiter.reset();
    creatorStore.reset();
    vi.restoreAllMocks();
  });

  // ── 1. Safe URL Validation & SSRF Defense ─────────────────────────────────────

  describe("Safe URL Validation & SSRF Defense", () => {
    it("should allow valid public HTTPS and HTTP URLs", () => {
      const validUrls = [
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb",
        "https://www.youtube.com/watch?v=1O_nUG1U0-I",
        "https://portfolio.photographer.com/gallery/1",
        "http://example.com/asset.jpg",
      ];
      for (const url of validUrls) {
        const result = validateSafeExternalUrl(url);
        expect(result.isValid).toBe(true);
        expect(result.sanitizedUrl).toBeDefined();
      }
    });

    it("should reject private, loopback, and internal network IP addresses (SSRF defense)", () => {
      const internalUrls = [
        "http://localhost:3000/api/keys",
        "http://127.0.0.1:8080/admin",
        "http://10.0.0.1/internal",
        "http://192.168.1.1/router",
        "http://172.16.0.1/secrets",
        "http://169.254.169.254/latest/meta-data/", // AWS metadata endpoint
        "http://[::1]/secret",
      ];
      for (const url of internalUrls) {
        const result = validateSafeExternalUrl(url);
        expect(result.isValid).toBe(false);
        expect(result.error).toMatch(/private or restricted local address/i);
      }
    });

    it("should reject disallowed protocols such as file, ftp, and javascript", () => {
      const dangerousProtocols = [
        "file:///etc/passwd",
        "ftp://ftp.example.com/files",
        "javascript:alert(1)",
        "data:text/html;base64,PHNjcmlwdD4=",
      ];
      for (const url of dangerousProtocols) {
        const result = validateSafeExternalUrl(url);
        expect(result.isValid).toBe(false);
      }
    });

    it("should reject URLs containing embedded credentials", () => {
      const result = validateSafeExternalUrl("https://admin:password@example.com/image.jpg");
      expect(result.isValid).toBe(false);
      expect(result.error).toMatch(/credentials/i);
    });

    it("should reject non-standard custom ports", () => {
      const result = validateSafeExternalUrl("https://example.com:8443/image.jpg");
      expect(result.isValid).toBe(false);
      expect(result.error).toMatch(/custom port/i);
    });
  });

  // ── 2. In-Memory Cache & Rate Limiting ────────────────────────────────────────

  describe("In-Memory Cache & Submission Rate Limiter", () => {
    it("should cache and retrieve values with TTL", () => {
      discoveryCache.set("test_key", { value: 42 }, 100);
      expect(discoveryCache.get<{ value: number }>("test_key")?.value).toBe(42);

      discoveryCache.delete("test_key");
      expect(discoveryCache.get("test_key")).toBeNull();
    });

    it("should expire cached items after TTL", () => {
      vi.useFakeTimers();
      try {
        discoveryCache.set("expiring_key", "hello", 1); // 1 second TTL
        expect(discoveryCache.get("expiring_key")).toBe("hello");

        vi.advanceTimersByTime(1500); // 1.5 seconds later
        expect(discoveryCache.get("expiring_key")).toBeNull();
      } finally {
        vi.useRealTimers();
      }
    });

    it("should enforce sliding window rate limiting for submissions", () => {
      const clientId = "user_ip_123";
      // Allow 3 requests per 10 seconds
      expect(submissionRateLimiter.isAllowed(clientId, 3, 10).allowed).toBe(true);
      expect(submissionRateLimiter.isAllowed(clientId, 3, 10).allowed).toBe(true);
      expect(submissionRateLimiter.isAllowed(clientId, 3, 10).allowed).toBe(true);

      const blocked = submissionRateLimiter.isAllowed(clientId, 3, 10);
      expect(blocked.allowed).toBe(false);
      expect(blocked.remaining).toBe(0);
      expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    });
  });

  // ── 3. YouTube Provider ───────────────────────────────────────────────────────

  describe("YouTube Provider (YouTube Data API v3)", () => {
    it("should return unconfigured status with curated tutorials when YOUTUBE_API_KEY is missing", async () => {
      const provider = new YouTubeProvider("");
      const status = provider.getStatus();
      expect(status.status).toBe("unconfigured");
      expect(status.requiresAuth).toBe(true);

      const items = await provider.search({ category: "standing" });
      expect(items.length).toBeGreaterThan(0);
      expect(items[0].platform).toBe("youtube");
      expect(items[0].embedUrl).toContain("https://www.youtube.com/embed/");
      expect(items[0].attribution.license).toBe("standard-youtube");
    });

    it("should filter curated YouTube tutorials by category and keyword", async () => {
      const provider = new YouTubeProvider("");
      const standing = await provider.search({ category: "standing" });
      expect(standing.every((i) => i.tags.includes("standing") || i.poseCategory === "standing")).toBe(true);

      const fashion = await provider.search({ category: "fashion" });
      expect(fashion.some((i) => i.tags.includes("fashion") || i.poseCategory === "fashion")).toBe(true);
    });

    it("should handle live API response when API key is provided", async () => {
      const mockApiResponse = {
        items: [
          {
            id: { videoId: "mock123" },
            snippet: {
              title: "Live YouTube Pose Tutorial",
              description: "How to pose naturally in portraits.",
              channelTitle: "Pro Portraits",
              channelId: "UCmockChannel",
              thumbnails: { high: { url: "https://i.ytimg.com/vi/mock123/hqdefault.jpg" } },
              publishedAt: "2026-01-01T00:00:00Z",
            },
          },
        ],
      };

      vi.spyOn(global, "fetch").mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockApiResponse,
      } as any);

      const provider = new YouTubeProvider("valid_mock_key");
      const items = await provider.search({ q: "portrait", limit: 5 });

      expect(items.length).toBe(1);
      expect(items[0].id).toBe("yt_mock123");
      expect(items[0].title).toBe("Live YouTube Pose Tutorial");
      expect(items[0].embedUrl).toBe("https://www.youtube.com/embed/mock123?rel=0&modestbranding=1");
      expect(items[0].creator.name).toBe("Pro Portraits");
    });

    it("should handle quota exhaustion (HTTP 403 / 429) gracefully by falling back to curated set", async () => {
      vi.spyOn(global, "fetch").mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => ({ error: { message: "quotaExceeded" } }),
      } as any);

      const provider = new YouTubeProvider("key_with_exhausted_quota");
      const items = await provider.search({ category: "standing" });

      expect(items.length).toBeGreaterThan(0);
      const status = provider.getStatus();
      expect(status.status).toBe("rate_limited");
      expect(status.quotaRemainingEstimated).toContain("0 units");
    });
  });

  // ── 4. Instagram Provider ─────────────────────────────────────────────────────

  describe("Instagram Provider (Official Graph & oEmbed)", () => {
    it("should report unconfigured status clearly explaining scraping prohibitions", () => {
      const provider = new InstagramProvider("", "");
      const status = provider.getStatus();
      expect(status.status).toBe("unconfigured");
      expect(status.message).toMatch(/scraping is strictly prohibited/i);
    });

    it("should return verified creator showcases with official embed guidelines", async () => {
      const provider = new InstagramProvider();
      const items = await provider.search({ category: "fashion" });

      expect(items.length).toBeGreaterThan(0);
      expect(items[0].platform).toBe("instagram");
      expect(items[0].attribution.license).toBe("instagram-embed-terms");
      expect(items[0].creator.verified).toBe(true);
    });
  });

  // ── 5. Pinterest Provider ─────────────────────────────────────────────────────

  describe("Pinterest Provider (API v5)", () => {
    it("should report unconfigured status clarifying OAuth2 requirements", () => {
      const provider = new PinterestProvider("");
      const status = provider.getStatus();
      expect(status.status).toBe("unconfigured");
      expect(status.message).toMatch(/OAuth2 authentication/i);
    });

    it("should return curated moodboard inspiration pins with attribution", async () => {
      const provider = new PinterestProvider();
      const items = await provider.search({});

      expect(items.length).toBeGreaterThan(0);
      expect(items[0].platform).toBe("pinterest");
      expect(items[0].attribution.license).toBe("pinterest-developer-terms");
    });
  });

  // ── 6. Creator Submissions Pipeline ──────────────────────────────────────────

  describe("Creator Submissions Pipeline", () => {
    it("should validate submission schema and reject missing consent declaration", () => {
      const invalidInput: any = {
        creatorName: "John Photographer",
        title: "Sunset Pose",
        description: "Hands relaxed in pockets, looking 45 degrees away.",
        contentUrl: "https://myportfolio.com/pose-1",
        mediaUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb",
        poseCategory: "standing",
        consentConfirmed: false, // Invalid: must be true
        modelReleaseConfirmed: true,
        license: "cc-by",
      };

      const result = creatorSubmissionSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it("should validate submission schema and reject missing model release", () => {
      const invalidInput: any = {
        creatorName: "John Photographer",
        title: "Sunset Pose",
        description: "Hands relaxed in pockets, looking 45 degrees away.",
        contentUrl: "https://myportfolio.com/pose-1",
        mediaUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb",
        poseCategory: "standing",
        consentConfirmed: true,
        modelReleaseConfirmed: false, // Invalid: must be true
        license: "cc-by",
      };

      const result = creatorSubmissionSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it("should accept valid submissions into pending_review moderation status", () => {
      const validInput = {
        creatorName: "Sarah Jenkins",
        creatorHandle: "@sarahj_shoots",
        creatorEmail: "sarah@example.com",
        title: "Relaxed Seated Stool Portrait",
        description: "Subject resting elbows comfortably on knees with gentle head tilt.",
        contentUrl: "https://unsplash.com/@sarahjenkins",
        mediaUrl: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80",
        poseCategory: "sitting",
        suggestedPoseSlug: "stool-perch-casual",
        consentConfirmed: true,
        modelReleaseConfirmed: true,
        license: "cc-by" as const,
        attributionRequirements: "Photo by Sarah Jenkins / CC BY 4.0",
      };

      const submitRes = creatorStore.submit(validInput);
      expect(submitRes.success).toBe(true);
      expect(submitRes.submission).toBeDefined();
      expect(submitRes.submission?.moderationStatus).toBe("pending_review");

      // Verify it appears in pending submissions
      const pending = creatorStore.getPending();
      expect(pending.some((s) => s.id === submitRes.submission?.id)).toBe(true);

      // Verify pending submissions DO NOT appear in public approved feed
      const approved = creatorStore.getApproved();
      expect(approved.some((s) => s.id === submitRes.submission?.id)).toBe(false);
    });

    it("should allow moderators to approve or reject submissions", () => {
      const validInput = {
        creatorName: "Review Test",
        title: "Test Pose",
        description: "Description of the test pose for moderation check.",
        contentUrl: "https://example.com/test",
        mediaUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb",
        poseCategory: "standing",
        consentConfirmed: true,
        modelReleaseConfirmed: true,
        license: "cc0" as const,
      };

      const { submission } = creatorStore.submit(validInput);
      expect(submission).toBeDefined();

      // Approve
      const approveRes = creatorStore.reviewSubmission(submission!.id, "approve", "mod_sarah");
      expect(approveRes.success).toBe(true);
      expect(approveRes.submission?.moderationStatus).toBe("approved");
      expect(approveRes.submission?.reviewedBy).toBe("mod_sarah");

      // Now appears in approved
      expect(creatorStore.getApproved().some((s) => s.id === submission!.id)).toBe(true);

      // Rejection flow
      const rejectRes = creatorStore.reviewSubmission(
        submission!.id,
        "reject",
        "mod_sarah",
        "Low image resolution"
      );
      expect(rejectRes.submission?.moderationStatus).toBe("rejected");
      expect(rejectRes.submission?.rejectionReason).toBe("Low image resolution");
      expect(creatorStore.getApproved().some((s) => s.id === submission!.id)).toBe(false);
    });
  });

  // ── 7. Dataset Safety Gate ────────────────────────────────────────────────────

  describe("Dataset Safety Gate (Phase 7 Protection)", () => {
    it("should strictly reject prohibited social media platforms from reference dataset candidacy", () => {
      const socialItems = [
        {
          id: "item_ig",
          sourceUrl: "https://www.instagram.com/p/ABC1234/",
          mediaUrl: "https://instagram.com/media/1",
          license: "consented-user",
          attribution: { license: "instagram-embed-terms" as any },
        },
        {
          id: "item_pin",
          sourceUrl: "https://www.pinterest.com/pin/1234567/",
          mediaUrl: "https://pinterest.com/media/2",
          license: "cc-by",
          attribution: { license: "pinterest-developer-terms" as any },
        },
        {
          id: "item_tiktok",
          sourceUrl: "https://www.tiktok.com/@creator/video/123",
          mediaUrl: "https://tiktok.com/vid.mp4",
          license: "cc0",
          attribution: { license: "cc0" as any },
        },
      ];

      for (const item of socialItems) {
        const evaluation = evaluateSocialContentForDatasetCandidate(item as any);
        expect(evaluation.eligibleForDatasetConsideration).toBe(false);
        expect(evaluation.violations.some((v) => v.includes("prohibited platform"))).toBe(true);
      }
    });

    it("should refuse dataset candidate promotion if consent or model release is unverified", () => {
      const unverifiedSubmission = {
        id: "sub_unverified",
        creatorName: "Unverified Creator",
        contentUrl: "https://example.com/asset",
        mediaUrl: "https://example.com/asset.jpg",
        title: "Test",
        description: "Test desc",
        poseCategory: "standing",
        consentConfirmed: false,
        modelReleaseConfirmed: false,
        license: "cc-by" as const,
        moderationStatus: "pending_review" as const,
        submittedAt: new Date().toISOString(),
      };

      const result = promoteToDatasetCandidate(unverifiedSubmission, {
        reviewerId: "reviewer_1",
        notes: "Trying to promote",
        anatomicalIntegrityConfirmed: true,
      });

      expect(result.success).toBe(false);
      expect(result.error).toMatch(/Safety check rejected promotion/i);
    });

    it("should require manual anatomical inspection confirmation before dataset candidate promotion", () => {
      const verifiedSubmission = {
        id: "sub_verified",
        creatorName: "Verified Creator",
        contentUrl: "https://verified-portfolio.com/asset",
        mediaUrl: "https://verified-portfolio.com/asset.jpg",
        title: "Clean Studio Portrait",
        description: "Clean studio photograph with full consent.",
        poseCategory: "standing",
        consentConfirmed: true,
        modelReleaseConfirmed: true,
        license: "consented-user" as const,
        moderationStatus: "approved" as const,
        submittedAt: new Date().toISOString(),
      };

      // Fails if anatomical inspection is not confirmed
      const failAudit = promoteToDatasetCandidate(verifiedSubmission, {
        reviewerId: "reviewer_1",
        notes: "Looking good but not yet inspected",
        anatomicalIntegrityConfirmed: false,
      });
      expect(failAudit.success).toBe(false);
      expect(failAudit.error).toMatch(/anatomical integrity inspection/i);

      // Succeeds when all checks pass
      const passAudit = promoteToDatasetCandidate(verifiedSubmission, {
        reviewerId: "reviewer_1",
        notes: "Passed 33-landmark inspection",
        anatomicalIntegrityConfirmed: true,
      });
      expect(passAudit.success).toBe(true);
      expect(passAudit.datasetCandidateId).toBeDefined();
    });
  });

  // ── 8. Discovery Registry Aggregator ──────────────────────────────────────────

  describe("Discovery Registry Aggregator", () => {
    it("should aggregate results across YouTube, Instagram, Pinterest, and Creator Community", async () => {
      const registry = new DiscoveryRegistry();
      const result = await registry.search({});

      expect(result.items.length).toBeGreaterThan(0);
      const platforms = new Set(result.items.map((i) => i.platform));
      expect(platforms.has("youtube")).toBe(true);
      expect(platforms.has("community")).toBe(true);
    });

    it("should filter results by platform", async () => {
      const registry = new DiscoveryRegistry();

      const ytOnly = await registry.search({ platform: "youtube" });
      expect(ytOnly.items.every((i) => i.platform === "youtube")).toBe(true);

      const communityOnly = await registry.search({ platform: "community" });
      expect(communityOnly.items.every((i) => i.platform === "community")).toBe(true);
    });

    it("should return live statuses for all registered providers", async () => {
      const registry = new DiscoveryRegistry();
      const statuses = await registry.getAllStatuses();

      expect(statuses.length).toBeGreaterThanOrEqual(4);
      const providerIds = statuses.map((s) => s.providerId);
      expect(providerIds).toContain("youtube");
      expect(providerIds).toContain("instagram");
      expect(providerIds).toContain("pinterest");
      expect(providerIds).toContain("creator");
    });
  });
});
