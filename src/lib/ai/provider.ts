/**
 * provider.ts — Multi-Provider AI Architecture for Priority Pose
 *
 * Implements a resilient, multi-tier AI routing framework supporting:
 * 1. Google Gemini (primary default)
 * 2. Groq (ultra-fast inference)
 * 3. OpenRouter (multi-model free routing)
 * 4. Cerebras (high-speed inference)
 * 5. Together AI (fallback inference)
 * 6. Local deterministic engine (100% offline, zero-cost guarantee)
 */

import { POSES } from "@/data/poses";
import { searchFestivals } from "@/data/festivals";
import type { Pose } from "@/types";
import { recommendPosesLocally } from "./localEngine";
import type {
  AIProviderName,
  AIRecommendationRequest,
  AIRecommendationResult,
  ProviderHealth,
  ProviderConfig,
  AIModelResponse,
} from "./types";

// ── Default Provider Configurations ──────────────────────────────────────────

export const DEFAULT_CONFIGS: Record<AIProviderName, ProviderConfig> = {
  gemini: {
    name: "gemini",
    modelId: "gemini-1.5-flash",
    timeoutMs: 9000,
    maxRetries: 1,
    endpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
  },
  groq: {
    name: "groq",
    modelId: "llama3-8b-8192",
    timeoutMs: 8000,
    maxRetries: 1,
    endpoint: "https://api.groq.com/openai/v1/chat/completions",
  },
  openrouter: {
    name: "openrouter",
    modelId: "mistralai/mistral-7b-instruct:free",
    timeoutMs: 12000,
    maxRetries: 1,
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
  },
  cerebras: {
    name: "cerebras",
    modelId: "llama3.1-8b",
    timeoutMs: 8000,
    maxRetries: 1,
    endpoint: "https://api.cerebras.ai/v1/chat/completions",
  },
  together: {
    name: "together",
    modelId: "meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo",
    timeoutMs: 10000,
    maxRetries: 1,
    endpoint: "https://api.together.xyz/v1/chat/completions",
  },
  local: {
    name: "local",
    modelId: "deterministic-keyword-v1",
    timeoutMs: 500,
    maxRetries: 0,
  },
};

// ── Health Tracking Singleton ────────────────────────────────────────────────

const healthRegistry = new Map<AIProviderName, ProviderHealth>([
  ["gemini", { name: "gemini", isHealthy: true, failureCount: 0, totalRequests: 0, totalSuccess: 0 }],
  ["groq", { name: "groq", isHealthy: true, failureCount: 0, totalRequests: 0, totalSuccess: 0 }],
  ["openrouter", { name: "openrouter", isHealthy: true, failureCount: 0, totalRequests: 0, totalSuccess: 0 }],
  ["cerebras", { name: "cerebras", isHealthy: true, failureCount: 0, totalRequests: 0, totalSuccess: 0 }],
  ["together", { name: "together", isHealthy: true, failureCount: 0, totalRequests: 0, totalSuccess: 0 }],
  ["local", { name: "local", isHealthy: true, failureCount: 0, totalRequests: 0, totalSuccess: 0 }],
]);

export function getProviderHealth(name: AIProviderName): ProviderHealth {
  return healthRegistry.get(name) || {
    name,
    isHealthy: true,
    failureCount: 0,
    totalRequests: 0,
    totalSuccess: 0,
  };
}

export function getAllProviderHealth(): ProviderHealth[] {
  return Array.from(healthRegistry.values());
}

export function recordSuccess(name: AIProviderName) {
  const current = getProviderHealth(name);
  healthRegistry.set(name, {
    ...current,
    isHealthy: true,
    failureCount: 0,
    lastSuccessAt: Date.now(),
    totalRequests: current.totalRequests + 1,
    totalSuccess: current.totalSuccess + 1,
  });
}

export function recordFailure(name: AIProviderName, errorMessage: string, isAuthError = false) {
  const current = getProviderHealth(name);
  const failureCount = current.failureCount + 1;
  healthRegistry.set(name, {
    ...current,
    isHealthy: isAuthError ? false : failureCount < 3,
    lastError: errorMessage,
    failureCount,
    totalRequests: current.totalRequests + 1,
  });
}

// ── Backoff with Jitter Calculation ──────────────────────────────────────────

export function calculateBackoff(attempt: number, baseMs = 300, maxMs = 2000): number {
  const exp = Math.min(maxMs, baseMs * Math.pow(2, attempt));
  const jitter = Math.random() * (exp * 0.25);
  return Math.round(exp + jitter);
}

// ── Prompt & Response Parsing Utilities ──────────────────────────────────────

export function buildSystemPrompt(userQuery: string, limit: number): string {
  const poseCatalog = POSES.map((p) => ({
    id: p.id,
    name: p.name,
    gender: p.gender,
    categories: p.categories,
    occasion: p.occasion,
    difficulty: p.difficulty,
    outfitTags: p.outfitTags,
    tags: p.tags,
  }));

  return `You are a photography and pose styling AI for Priority Pose. A user requests:
"${userQuery}"

Available pose catalogue:
${JSON.stringify(poseCatalog)}

Return ONLY a valid JSON object matching this exact schema:
{
  "reasoning": "1-2 sentence concise explanation of why these poses fit",
  "poseIds": ["pose-id-1", "pose-id-2", ...]
}

Rules:
1. ONLY return pose IDs present in the catalogue. Do NOT make up IDs.
2. Return up to ${limit} pose IDs ordered by relevance.
3. Factor in gender suitability, occasions, outfit context, and aesthetic balance.`;
}

export function parseModelResponse(rawText: string, limit: number): AIModelResponse | null {
  if (!rawText || typeof rawText !== "string") return null;

  try {
    const clean = rawText
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/g, "")
      .trim();

    const parsed = JSON.parse(clean);
    if (parsed && Array.isArray(parsed.poseIds)) {
      const validIds = parsed.poseIds
        .filter((id: unknown) => typeof id === "string" && POSES.some((p) => p.id === id))
        .slice(0, limit);

      return {
        reasoning: typeof parsed.reasoning === "string" ? parsed.reasoning : "Recommended poses based on your search.",
        poseIds: validIds,
      };
    }
  } catch {
    // Malformed JSON
  }
  return null;
}

// ── Provider Call Implementations ────────────────────────────────────────────

async function callGemini(prompt: string, config: ProviderConfig, apiKey: string): Promise<string | null> {
  const url = `${config.endpoint}?key=${apiKey}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json", maxOutputTokens: 1024 },
    }),
    signal: AbortSignal.timeout(config.timeoutMs),
  });

  if (response.status === 401 || response.status === 403) {
    recordFailure("gemini", `Auth error: HTTP ${response.status}`, true);
    return null;
  }

  if (!response.ok) {
    recordFailure("gemini", `HTTP ${response.status}`);
    return null;
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (text) recordSuccess("gemini");
  return text || null;
}

async function callOpenAICompatible(
  prompt: string,
  config: ProviderConfig,
  apiKey: string,
  extraHeaders: Record<string, string> = {}
): Promise<string | null> {
  if (!config.endpoint) return null;

  const response = await fetch(config.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify({
      model: config.modelId,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 1024,
      temperature: 0.2,
      response_format: { type: "json_object" },
    }),
    signal: AbortSignal.timeout(config.timeoutMs),
  });

  if (response.status === 401 || response.status === 403) {
    recordFailure(config.name, `Auth error: HTTP ${response.status}`, true);
    return null;
  }

  if (!response.ok) {
    recordFailure(config.name, `HTTP ${response.status}`);
    return null;
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  if (text) recordSuccess(config.name);
  return text || null;
}

// ── Multi-Provider Fallback Orchestrator ─────────────────────────────────────

export function getProviderPriorityList(): AIProviderName[] {
  const primary = (process.env.AI_PRIMARY_PROVIDER || "gemini").toLowerCase() as AIProviderName;
  const fallbackEnabled = process.env.AI_FALLBACK_ENABLED !== "false";

  const allProviders: AIProviderName[] = ["gemini", "groq", "openrouter", "cerebras", "together"];
  const list: AIProviderName[] = [];

  // Put primary provider first if valid
  if (allProviders.includes(primary)) {
    list.push(primary);
  }

  if (fallbackEnabled) {
    for (const p of allProviders) {
      if (!list.includes(p)) {
        list.push(p);
      }
    }
  }

  // Local engine is always the ultimate fallback
  list.push("local");
  return list;
}

function getApiKeyForProvider(provider: AIProviderName): string | undefined {
  switch (provider) {
    case "gemini":
      return process.env.GEMINI_API_KEY;
    case "groq":
      return process.env.GROQ_API_KEY;
    case "openrouter":
      return process.env.OPENROUTER_API_KEY;
    case "cerebras":
      return process.env.CEREBRAS_API_KEY;
    case "together":
      return process.env.TOGETHER_API_KEY;
    default:
      return undefined;
  }
}

/**
 * Main entry point: Executes multi-provider AI recommendation with automatic fallbacks.
 */
export async function recommendPoses(
  request: AIRecommendationRequest
): Promise<AIRecommendationResult> {
  const startTime = Date.now();
  const { userQuery, limit = 8 } = request;
  const clampedLimit = Math.min(Math.max(1, limit), 12);
  const prompt = buildSystemPrompt(userQuery, clampedLimit);

  const priorityList = getProviderPriorityList();

  for (const provider of priorityList) {
    // 1. Local fallback
    if (provider === "local") {
      const result = recommendPosesLocally(userQuery, clampedLimit);
      return {
        ...result,
        durationMs: Date.now() - startTime,
        festivalSuggestion: detectFestivalSuggestion(userQuery),
      };
    }

    // 2. Check API key presence
    const apiKey = getApiKeyForProvider(provider);
    if (!apiKey) {
      continue; // Skip silently if key is not configured
    }

    // 3. Check health status
    const health = getProviderHealth(provider);
    if (!health.isHealthy) {
      continue; // Skip if unhealthy due to consecutive failures or auth error
    }

    const config = DEFAULT_CONFIGS[provider];

    try {
      let rawText: string | null = null;

      if (provider === "gemini") {
        rawText = await callGemini(prompt, config, apiKey);
      } else if (provider === "openrouter") {
        rawText = await callOpenAICompatible(prompt, config, apiKey, {
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://priority-pose.vercel.app",
          "X-Title": "Priority Pose",
        });
      } else {
        // Groq, Cerebras, Together AI
        rawText = await callOpenAICompatible(prompt, config, apiKey);
      }

      if (rawText) {
        const parsed = parseModelResponse(rawText, clampedLimit);
        if (parsed && parsed.poseIds.length > 0) {
          const poses = parsed.poseIds
            .map((id) => POSES.find((p) => p.id === id))
            .filter(Boolean) as Pose[];

          // Supplement with local recommendations if fewer than 3 poses returned
          if (poses.length < 3) {
            const localFallback = recommendPosesLocally(userQuery, clampedLimit);
            const merged = [
              ...poses,
              ...localFallback.poses.filter((p) => !poses.some((existing) => existing.id === p.id)),
            ].slice(0, clampedLimit);

            return {
              poses: merged,
              reasoning: parsed.reasoning || localFallback.reasoning,
              aiAvailable: true,
              provider,
              fallback: false,
              festivalSuggestion: detectFestivalSuggestion(userQuery),
              durationMs: Date.now() - startTime,
            };
          }

          return {
            poses,
            reasoning: parsed.reasoning,
            aiAvailable: true,
            provider,
            fallback: false,
            festivalSuggestion: detectFestivalSuggestion(userQuery),
            durationMs: Date.now() - startTime,
          };
        }
      }
    } catch (err) {
      const error = err as Error;
      recordFailure(provider, error.message);
    }
  }

  // Guaranteed fallback
  const finalLocal = recommendPosesLocally(userQuery, clampedLimit);
  return {
    ...finalLocal,
    durationMs: Date.now() - startTime,
    festivalSuggestion: detectFestivalSuggestion(userQuery),
  };
}

// ── Festival Helper ──────────────────────────────────────────────────────────

function detectFestivalSuggestion(userQuery: string): { slug: string; name: string } | null {
  const matches = searchFestivals(userQuery);
  if (matches.length > 0) {
    return { slug: matches[0].slug, name: matches[0].name };
  }
  return null;
}
