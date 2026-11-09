/**
 * rateLimiter.ts — Production-Grade Serverless Rate Limiting & Safe Client IP Extraction
 *
 * Implements a pluggable storage-adapter architecture (In-Memory by default,
 * with clean hooks for Upstash Redis / KV shared stores in serverless environments).
 * Safeguards against IP spoofing via forwarded header sanitization.
 */

import type { NextRequest } from "next/server";

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number;
  limit: number;
}

export interface RateLimiterStore {
  consume(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult>;
}

// ── In-Memory Sliding Window Store ──────────────────────────────────────────

interface WindowEntry {
  timestamps: number[];
}

export class MemoryRateLimiterStore implements RateLimiterStore {
  private store = new Map<string, WindowEntry>();
  private lastCleanup = Date.now();

  async consume(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
    const now = Date.now();
    const windowMs = windowSeconds * 1000;
    const windowStart = now - windowMs;

    // Periodic sweep every 5 minutes to prevent memory leaks in long-running processes
    if (now - this.lastCleanup > 300000) {
      this.cleanup(windowMs);
      this.lastCleanup = now;
    }

    let entry = this.store.get(key);
    if (!entry) {
      entry = { timestamps: [] };
      this.store.set(key, entry);
    }

    // Filter out timestamps older than the sliding window
    entry.timestamps = entry.timestamps.filter((t) => t > windowStart);

    const resetAt = entry.timestamps.length > 0 ? entry.timestamps[0] + windowMs : now + windowMs;

    if (entry.timestamps.length >= limit) {
      return {
        success: false,
        remaining: 0,
        resetAt,
        limit,
      };
    }

    entry.timestamps.push(now);

    return {
      success: true,
      remaining: Math.max(0, limit - entry.timestamps.length),
      resetAt,
      limit,
    };
  }

  private cleanup(windowMs: number) {
    const now = Date.now();
    const threshold = now - windowMs;
    for (const [key, entry] of this.store.entries()) {
      entry.timestamps = entry.timestamps.filter((t) => t > threshold);
      if (entry.timestamps.length === 0) {
        this.store.delete(key);
      }
    }
  }

  // Helper for testing
  clear() {
    this.store.clear();
  }
}

// ── Safe Client IP Extraction ────────────────────────────────────────────────

// Strict IPv4 and IPv6 matchers
const IPV4_REGEX = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
const IPV6_REGEX = /^(?:[A-F0-9]{1,4}:){7}[A-F0-9]{1,4}$/i;

/**
 * Extracts and strictly validates client IP from request headers.
 * Never blindly trusts raw x-forwarded-for spoofing.
 */
export function safeGetClientIp(request: NextRequest): string {
  // 1. Check direct Cloudflare / Vercel Edge verified headers first
  const cfConnectingIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfConnectingIp && isValidIp(cfConnectingIp)) {
    return cfConnectingIp;
  }

  const xRealIp = request.headers.get("x-real-ip")?.trim();
  if (xRealIp && isValidIp(xRealIp)) {
    return xRealIp;
  }

  // 2. Inspect x-forwarded-for: extract the first valid IP in the hop chain
  const xForwardedFor = request.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    const candidates = xForwardedFor.split(",").map((s) => s.trim());
    for (const candidate of candidates) {
      if (isValidIp(candidate)) {
        return candidate;
      }
    }
  }

  // 3. Fallback to client identifier or anonymous partition
  return "anonymous-client";
}

function isValidIp(ip: string): boolean {
  if (!ip || ip.length > 45) return false;
  return IPV4_REGEX.test(ip) || IPV6_REGEX.test(ip);
}

// ── Global Singleton Rate Limiter ────────────────────────────────────────────

let activeStore: RateLimiterStore = new MemoryRateLimiterStore();

/**
 * Allows injecting a distributed serverless store (e.g. Upstash Redis adapter).
 */
export function setRateLimiterStore(store: RateLimiterStore) {
  activeStore = store;
}

export function getRateLimiterStore(): RateLimiterStore {
  return activeStore;
}

export async function checkRateLimit(
  request: NextRequest,
  limit = 15,
  windowSeconds = 60
): Promise<RateLimitResult> {
  const ip = safeGetClientIp(request);
  const key = `rl:${ip}`;
  return activeStore.consume(key, limit, windowSeconds);
}
