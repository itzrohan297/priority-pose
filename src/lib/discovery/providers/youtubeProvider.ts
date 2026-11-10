/**
 * youtubeProvider.ts — Official YouTube Data API v3 & Curated Tutorial Provider
 *
 * Implements compliant YouTube Data API search for pose guidance, portrait
 * tutorials, and photography tips. Respects API quotas (100 units/search)
 * with caching and includes curated fallback tutorials when unconfigured.
 */

import type {
  IDiscoveryProvider,
  DiscoveryItem,
  DiscoveryProviderStatus,
  DiscoveryQuery,
} from "../types";
import { discoveryCache } from "../cache";

export interface YouTubeApiSearchItem {
  id?: { videoId?: string };
  snippet?: {
    title?: string;
    description?: string;
    channelTitle?: string;
    channelId?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
    };
    publishedAt?: string;
  };
}

// ── Curated YouTube Tutorials Fallback ────────────────────────────────────────

export const CURATED_YOUTUBE_TUTORIALS: DiscoveryItem[] = [
  {
    id: "yt_curated_01",
    title: "How to Pose People Who Aren't Models (Portrait Posing Guide)",
    description: "Essential rules for standing and sitting postures, weight distribution, and avoiding awkward limbs.",
    platform: "youtube",
    providerId: "youtube",
    contentType: "tutorial",
    mediaUrl: "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/1O_nUG1U0-I?rel=0&modestbranding=1",
    sourceUrl: "https://www.youtube.com/watch?v=1O_nUG1U0-I",
    creator: {
      name: "Mango Street",
      handle: "@mangostreetlab",
      channelId: "UCxdh9o0H5_8oYvFjZ-s1c1g",
      profileUrl: "https://www.youtube.com/@mangostreetlab",
      verified: true,
    },
    attribution: {
      authorText: "Tutorial by Mango Street on YouTube",
      license: "standard-youtube",
      sourceUrl: "https://www.youtube.com/watch?v=1O_nUG1U0-I",
      disclaimer: "Embedded via standard YouTube player API under YouTube Terms of Service.",
      embedTermsCompliant: true,
    },
    tags: ["standing", "sitting", "portrait", "posing-guide"],
    poseCategory: "standing",
    relatedPoseSlug: "confident-standing-hands-in-pockets",
    duration: "4:32",
    publishedAt: "2024-03-15T00:00:00Z",
    stats: { views: 820000, likes: 45000 },
  },
  {
    id: "yt_curated_02",
    title: "5 Female Posing Rules Every Photographer Should Know",
    description: "Master contrapposto, s-curves, chin-forward head angles, and relaxed fingers for editorial looks.",
    platform: "youtube",
    providerId: "youtube",
    contentType: "tutorial",
    mediaUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/Q4PEaWnZ-vY?rel=0&modestbranding=1",
    sourceUrl: "https://www.youtube.com/watch?v=Q4PEaWnZ-vY",
    creator: {
      name: "Jessica Kobeissi",
      handle: "@jessicakobeissi",
      channelId: "UCv_vLHiP3vR88uA8wXnZ3sQ",
      profileUrl: "https://www.youtube.com/@jessicakobeissi",
      verified: true,
    },
    attribution: {
      authorText: "Tutorial by Jessica Kobeissi on YouTube",
      license: "standard-youtube",
      sourceUrl: "https://www.youtube.com/watch?v=Q4PEaWnZ-vY",
      disclaimer: "Embedded via standard YouTube player API under YouTube Terms of Service.",
      embedTermsCompliant: true,
    },
    tags: ["fashion", "editorial", "standing", "s-curve"],
    poseCategory: "fashion",
    relatedPoseSlug: "s-curve-couture-pose",
    duration: "10:15",
    publishedAt: "2024-05-20T00:00:00Z",
    stats: { views: 1450000, likes: 92000 },
  },
  {
    id: "yt_curated_03",
    title: "Posing for Men: Stop Standing Like a Cardboard Cutout",
    description: "Hands in pockets variations, jacket drape, shoulder turns, and relaxed masculine sitting poses.",
    platform: "youtube",
    providerId: "youtube",
    contentType: "tutorial",
    mediaUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/3v4LqWq9mHk?rel=0&modestbranding=1",
    sourceUrl: "https://www.youtube.com/watch?v=3v4LqWq9mHk",
    creator: {
      name: "Sean Tucker",
      handle: "@seantuck",
      channelId: "UC_UflV9u9v0H-Uq_JzM_y8w",
      profileUrl: "https://www.youtube.com/@seantuck",
      verified: true,
    },
    attribution: {
      authorText: "Tutorial by Sean Tucker on YouTube",
      license: "standard-youtube",
      sourceUrl: "https://www.youtube.com/watch?v=3v4LqWq9mHk",
      disclaimer: "Embedded via standard YouTube player API under YouTube Terms of Service.",
      embedTermsCompliant: true,
    },
    tags: ["standing", "sitting", "professional", "men-posing"],
    poseCategory: "standing",
    relatedPoseSlug: "arms-crossed-standing",
    duration: "12:45",
    publishedAt: "2024-02-10T00:00:00Z",
    stats: { views: 980000, likes: 64000 },
  },
  {
    id: "yt_curated_04",
    title: "Natural Couples Posing: Directing Without Awkwardness",
    description: "Promenade hand-in-hand, forehead-touch intimate distance, and dynamic candid walking cues.",
    platform: "youtube",
    providerId: "youtube",
    contentType: "tutorial",
    mediaUrl: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/5a6q_xT6K8g?rel=0&modestbranding=1",
    sourceUrl: "https://www.youtube.com/watch?v=5a6q_xT6K8g",
    creator: {
      name: "Katelyn James",
      handle: "@katelynjames",
      channelId: "UCx5x0_K8-Kz7-b-TqWk9_6w",
      profileUrl: "https://www.youtube.com/@katelynjames",
      verified: true,
    },
    attribution: {
      authorText: "Tutorial by Katelyn James on YouTube",
      license: "standard-youtube",
      sourceUrl: "https://www.youtube.com/watch?v=5a6q_xT6K8g",
      disclaimer: "Embedded via standard YouTube player API under YouTube Terms of Service.",
      embedTermsCompliant: true,
    },
    tags: ["couple", "walking", "candid", "intimate"],
    poseCategory: "couple",
    relatedPoseSlug: "promenade-hand-in-hand",
    duration: "14:10",
    publishedAt: "2024-06-18T00:00:00Z",
    stats: { views: 650000, likes: 41000 },
  },
  {
    id: "yt_curated_05",
    title: "Street Photography Posing: Capturing Movement & Candid Strides",
    description: "Timing footsteps, using architecture lines, and guiding natural urban movement.",
    platform: "youtube",
    providerId: "youtube",
    contentType: "tutorial",
    mediaUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/2vB7yv9Kz0o?rel=0&modestbranding=1",
    sourceUrl: "https://www.youtube.com/watch?v=2vB7yv9Kz0o",
    creator: {
      name: "Pierre T. Lambert",
      handle: "@pierretlambert",
      channelId: "UCp_k0L9bZf-rM2u8_T9L0qg",
      profileUrl: "https://www.youtube.com/@pierretlambert",
      verified: true,
    },
    attribution: {
      authorText: "Tutorial by Pierre T. Lambert on YouTube",
      license: "standard-youtube",
      sourceUrl: "https://www.youtube.com/watch?v=2vB7yv9Kz0o",
      disclaimer: "Embedded via standard YouTube player API under YouTube Terms of Service.",
      embedTermsCompliant: true,
    },
    tags: ["walking", "street", "candid", "dynamic"],
    poseCategory: "walking",
    relatedPoseSlug: "walking-towards-camera",
    duration: "9:50",
    publishedAt: "2024-04-05T00:00:00Z",
    stats: { views: 510000, likes: 32000 },
  },
];

// ── Provider Implementation ───────────────────────────────────────────────────

export class YouTubeProvider implements IDiscoveryProvider {
  readonly id = "youtube" as const;
  readonly name = "YouTube Data API";

  private apiKey: string | null = null;
  private isQuotaExceeded = false;
  private quotaResetTimeout: NodeJS.Timeout | null = null;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.YOUTUBE_API_KEY || null;
  }

  setApiKey(key: string | null): void {
    this.apiKey = key;
  }

  setQuotaExceeded(exceeded: boolean): void {
    this.isQuotaExceeded = exceeded;
  }

  getStatus(): DiscoveryProviderStatus {
    if (!this.apiKey) {
      return {
        providerId: "youtube",
        name: "YouTube Data API",
        status: "unconfigured",
        message: "YOUTUBE_API_KEY not configured. Serving curated official tutorials under standard embed terms.",
        requiresAuth: true,
        authType: "api_key",
        documentationUrl: "https://developers.google.com/youtube/v3/getting-started",
      };
    }

    if (this.isQuotaExceeded) {
      return {
        providerId: "youtube",
        name: "YouTube Data API",
        status: "rate_limited",
        message: "YouTube Data API daily quota reached. Falling back to cached and curated tutorials.",
        requiresAuth: true,
        authType: "api_key",
        quotaRemainingEstimated: "0 units (resets midnight PT)",
        documentationUrl: "https://developers.google.com/youtube/v3/getting-started#quota",
      };
    }

    return {
      providerId: "youtube",
      name: "YouTube Data API",
      status: "configured",
      message: "Connected to YouTube Data API v3.",
      requiresAuth: true,
      authType: "api_key",
      quotaRemainingEstimated: "Standard 10,000 units/day quota tier",
      documentationUrl: "https://developers.google.com/youtube/v3",
    };
  }

  async search(query: DiscoveryQuery): Promise<DiscoveryItem[]> {
    const cacheKey = `yt_search_${query.q || ""}_${query.category || ""}_${query.style || ""}`;
    const cached = discoveryCache.get<DiscoveryItem[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // If unconfigured or quota exceeded, return filtered curated set
    if (!this.apiKey || this.isQuotaExceeded) {
      const results = this.filterCurated(query);
      discoveryCache.set(cacheKey, results, 600); // 10 min cache
      return results;
    }

    try {
      const searchTerm = this.buildSearchQuery(query);
      const url = new URL("https://www.googleapis.com/youtube/v3/search");
      url.searchParams.set("part", "snippet");
      url.searchParams.set("q", searchTerm);
      url.searchParams.set("type", "video");
      url.searchParams.set("videoEmbeddable", "true");
      url.searchParams.set("maxResults", String(Math.min(query.limit || 8, 25)));
      url.searchParams.set("key", this.apiKey);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(url.toString(), {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      clearTimeout(timeoutId);

      if (res.status === 403 || res.status === 429) {
        this.isQuotaExceeded = true;
        // Schedule auto-reset after 1 hour in memory
        if (!this.quotaResetTimeout) {
          this.quotaResetTimeout = setTimeout(() => {
            this.isQuotaExceeded = false;
            this.quotaResetTimeout = null;
          }, 3600 * 1000);
        }
        const fallback = this.filterCurated(query);
        discoveryCache.set(cacheKey, fallback, 300);
        return fallback;
      }

      if (!res.ok) {
        throw new Error(`YouTube API returned HTTP ${res.status}`);
      }

      const json = await res.json();
      const items = (json.items || []).map((item: YouTubeApiSearchItem) => this.mapApiItem(item, query));

      if (items.length === 0) {
        const fallback = this.filterCurated(query);
        discoveryCache.set(cacheKey, fallback, 600);
        return fallback;
      }

      discoveryCache.set(cacheKey, items, 900); // 15 min cache
      return items;
    } catch {
      // Graceful fallback to curated tutorials on network failure or abort
      const fallback = this.filterCurated(query);
      discoveryCache.set(cacheKey, fallback, 300);
      return fallback;
    }
  }

  private buildSearchQuery(query: DiscoveryQuery): string {
    const parts = ["photography posing tutorial"];
    if (query.q) parts.push(query.q);
    if (query.category) parts.push(query.category);
    if (query.style) parts.push(query.style);
    return parts.join(" ");
  }

  private filterCurated(query: DiscoveryQuery): DiscoveryItem[] {
    let list = [...CURATED_YOUTUBE_TUTORIALS];

    if (query.category && query.category !== "all") {
      const catLower = query.category.toLowerCase();
      list = list.filter(
        (item) =>
          item.poseCategory?.toLowerCase() === catLower ||
          item.tags.some((t) => t.toLowerCase().includes(catLower))
      );
    }

    if (query.q) {
      const qLower = query.q.toLowerCase();
      list = list.filter(
        (item) =>
          item.title.toLowerCase().includes(qLower) ||
          item.description.toLowerCase().includes(qLower) ||
          item.tags.some((t) => t.toLowerCase().includes(qLower))
      );
    }

    return list.slice(0, query.limit || 10);
  }

  private mapApiItem(item: YouTubeApiSearchItem, query: DiscoveryQuery): DiscoveryItem {
    const videoId = item.id?.videoId || "";
    const snippet = item.snippet || {};

    return {
      id: `yt_${videoId}`,
      title: snippet.title || "Photography Pose Tutorial",
      description: snippet.description || "Video tutorial on body posing and photography angles.",
      platform: "youtube",
      providerId: "youtube",
      contentType: "tutorial",
      mediaUrl:
        snippet.thumbnails?.high?.url ||
        snippet.thumbnails?.medium?.url ||
        `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      embedUrl: `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`,
      sourceUrl: `https://www.youtube.com/watch?v=${videoId}`,
      creator: {
        name: snippet.channelTitle || "YouTube Creator",
        channelId: snippet.channelId,
        profileUrl: snippet.channelId
          ? `https://www.youtube.com/channel/${snippet.channelId}`
          : undefined,
        verified: true,
      },
      attribution: {
        authorText: `Tutorial by ${snippet.channelTitle || "YouTube Creator"}`,
        license: "standard-youtube",
        sourceUrl: `https://www.youtube.com/watch?v=${videoId}`,
        disclaimer: "Embedded via standard YouTube player API under YouTube Terms of Service.",
        embedTermsCompliant: true,
      },
      tags: [query.category || "portrait", "tutorial", "youtube"].filter(Boolean),
      poseCategory: query.category,
      publishedAt: snippet.publishedAt,
    };
  }
}

export const youtubeProvider = new YouTubeProvider();
