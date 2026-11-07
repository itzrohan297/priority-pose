/**
 * types.ts — Priority Pose AI Provider Interfaces & Configuration Types
 */

import type { Pose } from "@/types";

export type AIProviderName = "gemini" | "groq" | "openrouter" | "cerebras" | "together" | "local";

export interface AIRecommendationRequest {
  userQuery: string;
  limit?: number;
}

export interface AIRecommendationResult {
  poses: Pose[];
  reasoning: string;
  aiAvailable: boolean;
  provider: AIProviderName;
  fallback: boolean;
  festivalSuggestion?: { slug: string; name: string } | null;
  durationMs?: number;
}

export interface ProviderHealth {
  name: AIProviderName;
  isHealthy: boolean;
  lastError?: string;
  lastSuccessAt?: number;
  failureCount: number;
  totalRequests: number;
  totalSuccess: number;
}

export interface ProviderConfig {
  name: AIProviderName;
  modelId: string;
  timeoutMs: number;
  maxRetries: number;
  endpoint?: string;
}

export interface AIModelResponse {
  reasoning: string;
  poseIds: string[];
}
