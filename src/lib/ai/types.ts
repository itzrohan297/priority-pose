/**
 * types.ts — Priority Pose AI Provider Interfaces, Configuration & Health Types
 */

import type { Pose } from "@/types";

export type AIProviderName = "gemini" | "groq" | "openrouter" | "cerebras" | "together" | "local";

export type CircuitBreakerState = "closed" | "open" | "half-open";

export interface AIRecommendationRequest {
  userQuery: string;
  limit?: number;
  occasion?: string;
  outfit?: string;
  location?: string;
  mood?: string;
  style?: string;
  difficulty?: "beginner" | "intermediate" | "advanced";
  cameraAngle?: string;
  lighting?: string;
  groupSize?: "solo" | "couple" | "group";
  festivalSlug?: string;
}

export interface AIRecommendationResult {
  poses: Pose[];
  reasoning: string;
  aiAvailable: boolean;
  provider: AIProviderName;
  fallback: boolean;
  festivalSuggestion?: { slug: string; name: string } | null;
  durationMs?: number;
  modelId?: string;
  confidence?: number;
}

export interface ProviderHealth {
  name: AIProviderName;
  isHealthy: boolean;
  circuitState: CircuitBreakerState;
  failureCount: number;
  totalRequests: number;
  totalSuccess: number;
  cooldownUntil?: number;
  lastError?: string;
  lastSuccessAt?: number;
  lastFailureAt?: number;
  avgLatencyMs?: number;
}

export interface ProviderConfig {
  name: AIProviderName;
  modelId: string;
  timeoutMs: number;
  maxRetries: number;
  endpoint?: string;
  circuitCooldownMs: number;
}

export interface AIModelResponse {
  reasoning: string;
  poseIds: string[];
}
