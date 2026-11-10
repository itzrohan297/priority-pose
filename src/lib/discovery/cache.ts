/**
 * cache.ts — Discovery In-Memory Cache & Rate Limiting
 *
 * Provides TTL caching to respect YouTube Data API quotas (100 units/search)
 * and sliding-window rate limiting for creator submissions.
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

class InMemoryCache {
  private store: Map<string, CacheEntry<unknown>> = new Map();

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.data as T;
  }

  set<T>(key: string, data: T, ttlSeconds: number = 900): void {
    this.store.set(key, {
      data,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  size(): number {
    // Purge expired entries on count check
    const now = Date.now();
    for (const [k, v] of this.store.entries()) {
      if (now > v.expiresAt) {
        this.store.delete(k);
      }
    }
    return this.store.size;
  }
}

export const discoveryCache = new InMemoryCache();

// ── Rate Limiter for Submissions ──────────────────────────────────────────────

interface RateLimitRecord {
  timestamps: number[];
}

class SubmissionRateLimiter {
  private records: Map<string, RateLimitRecord> = new Map();

  isAllowed(
    clientId: string,
    maxRequests: number = 5,
    windowSeconds: number = 600
  ): { allowed: boolean; remaining: number; retryAfterSeconds?: number } {
    const now = Date.now();
    const windowStart = now - windowSeconds * 1000;

    let record = this.records.get(clientId);
    if (!record) {
      record = { timestamps: [] };
      this.records.set(clientId, record);
    }

    // Filter out old timestamps
    record.timestamps = record.timestamps.filter((ts) => ts > windowStart);

    if (record.timestamps.length >= maxRequests) {
      const oldest = record.timestamps[0];
      const retryAfterSeconds = Math.ceil((oldest + windowSeconds * 1000 - now) / 1000);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, retryAfterSeconds),
      };
    }

    record.timestamps.push(now);
    return {
      allowed: true,
      remaining: maxRequests - record.timestamps.length,
    };
  }

  reset(clientId?: string): void {
    if (clientId) {
      this.records.delete(clientId);
    } else {
      this.records.clear();
    }
  }
}

export const submissionRateLimiter = new SubmissionRateLimiter();
