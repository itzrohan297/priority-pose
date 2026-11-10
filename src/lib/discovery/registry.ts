/**
 * registry.ts — Discovery Provider Registry & Search Aggregator
 *
 * Coordinates modular discovery providers (YouTube, Instagram, Pinterest, Creator Submissions),
 * monitors provider health/status, merges and deduplicates results, and caches responses.
 */

import type {
  IDiscoveryProvider,
  DiscoveryItem,
  DiscoveryProviderStatus,
  DiscoveryQuery,
  DiscoverySearchResult,
} from "./types";
import { youtubeProvider } from "./providers/youtubeProvider";
import { instagramProvider } from "./providers/instagramProvider";
import { pinterestProvider } from "./providers/pinterestProvider";
import { creatorStore } from "./creatorSubmissions";
import { discoveryCache } from "./cache";

export class DiscoveryRegistry {
  private providers: Map<string, IDiscoveryProvider> = new Map();

  constructor() {
    this.registerProvider(youtubeProvider);
    this.registerProvider(instagramProvider);
    this.registerProvider(pinterestProvider);
  }

  registerProvider(provider: IDiscoveryProvider): void {
    this.providers.set(provider.id, provider);
  }

  getProvider(id: string): IDiscoveryProvider | undefined {
    return this.providers.get(id);
  }

  async getAllStatuses(): Promise<DiscoveryProviderStatus[]> {
    const statuses: DiscoveryProviderStatus[] = [];

    for (const provider of this.providers.values()) {
      try {
        const s = await provider.getStatus();
        statuses.push(s);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Failed to retrieve provider status";
        statuses.push({
          providerId: provider.id,
          name: provider.name,
          status: "error",
          message,
          requiresAuth: true,
        });
      }
    }

    // Add Creator Community provider status
    const pendingCount = creatorStore.getPending().length;
    const approvedCount = creatorStore.getApproved().length;
    statuses.push({
      providerId: "creator",
      name: "Creator Community & Submissions",
      status: "configured",
      message: `${approvedCount} approved community poses, ${pendingCount} awaiting moderation.`,
      requiresAuth: false,
      authType: "creator_token",
      documentationUrl: "/discovery#submit",
    });

    return statuses;
  }

  async search(query: DiscoveryQuery): Promise<DiscoverySearchResult> {
    const cacheKey = `registry_search_${JSON.stringify(query)}`;
    const cached = discoveryCache.get<DiscoverySearchResult>(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }

    const targetPlatform = query.platform || "all";
    const items: DiscoveryItem[] = [];

    // 1. Fetch from registered platform providers
    const searchPromises: Promise<DiscoveryItem[]>[] = [];

    for (const [id, provider] of this.providers.entries()) {
      if (targetPlatform !== "all" && targetPlatform !== id) {
        continue;
      }
      searchPromises.push(
        provider.search(query).catch(() => [])
      );
    }

    // 2. Fetch approved Creator submissions if requested
    if (targetPlatform === "all" || targetPlatform === "community") {
      const approvedSubmissions = creatorStore.getApproved(query.category);
      let creatorItems = approvedSubmissions.map((s) => creatorStore.toDiscoveryItem(s));

      if (query.q) {
        const qLower = query.q.toLowerCase();
        creatorItems = creatorItems.filter(
          (item) =>
            item.title.toLowerCase().includes(qLower) ||
            item.description.toLowerCase().includes(qLower) ||
            item.tags.some((t) => t.toLowerCase().includes(qLower)) ||
            item.creator.name.toLowerCase().includes(qLower)
        );
      }
      items.push(...creatorItems);
    }

    // Wait for all platform search promises
    const platformResults = await Promise.all(searchPromises);
    for (const batch of platformResults) {
      items.push(...batch);
    }

    // Filter by content type if specified
    let filteredItems = items;
    if (query.contentType && query.contentType !== "all") {
      filteredItems = filteredItems.filter((item) => item.contentType === query.contentType);
    }

    // Deduplicate by ID
    const seen = new Set<string>();
    const uniqueItems: DiscoveryItem[] = [];
    for (const item of filteredItems) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        uniqueItems.push(item);
      }
    }

    // Sort: Tutorials & high-view tutorials first, then fresh community submissions
    uniqueItems.sort((a, b) => {
      // Prioritize items with media
      if (a.embedUrl && !b.embedUrl) return -1;
      if (!a.embedUrl && b.embedUrl) return 1;
      return 0;
    });

    const statuses = await this.getAllStatuses();

    const result: DiscoverySearchResult = {
      items: uniqueItems.slice(0, query.limit || 24),
      total: uniqueItems.length,
      providers: statuses,
      cached: false,
      query,
    };

    discoveryCache.set(cacheKey, result, 300); // 5 min cache
    return result;
  }
}

export const discoveryRegistry = new DiscoveryRegistry();
