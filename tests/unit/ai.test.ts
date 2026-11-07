import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  buildSystemPrompt,
  parseModelResponse,
  calculateBackoff,
  getProviderPriorityList,
  getProviderHealth,
  recordSuccess,
  recordFailure,
  recommendPoses,
} from "@/lib/ai/provider";
import { recommendPosesLocally } from "@/lib/ai/localEngine";
import { POSES } from "@/data/poses";

describe("Multi-Provider AI Architecture", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  describe("buildSystemPrompt", () => {
    it("includes user query and catalogue in prompt", () => {
      const prompt = buildSystemPrompt("professional LinkedIn headshot", 5);
      expect(prompt).toContain("professional LinkedIn headshot");
      expect(prompt).toContain("Available pose catalogue");
      expect(prompt).toContain("poseIds");
    });
  });

  describe("parseModelResponse", () => {
    it("parses valid JSON without markdown fences", () => {
      const raw = JSON.stringify({
        reasoning: "Great formal poses for corporate portraits.",
        poseIds: [POSES[0].id, POSES[1].id],
      });
      const parsed = parseModelResponse(raw, 5);
      expect(parsed).not.toBeNull();
      expect(parsed?.poseIds).toEqual([POSES[0].id, POSES[1].id]);
      expect(parsed?.reasoning).toContain("Great formal poses");
    });

    it("strips markdown json fences and handles whitespace", () => {
      const raw = `\`\`\`json
{
  "reasoning": "Stylish casual options.",
  "poseIds": ["${POSES[0].id}", "invalid-non-existent-id"]
}
\`\`\``;
      const parsed = parseModelResponse(raw, 5);
      expect(parsed).not.toBeNull();
      expect(parsed?.poseIds).toEqual([POSES[0].id]); // Invalid ID is discarded
    });

    it("returns null for malformed or non-JSON responses", () => {
      expect(parseModelResponse("I recommend poses 1 and 2", 5)).toBeNull();
      expect(parseModelResponse("", 5)).toBeNull();
    });
  });

  describe("calculateBackoff", () => {
    it("grows exponentially and includes jitter", () => {
      const b0 = calculateBackoff(0, 100, 1000);
      const b1 = calculateBackoff(1, 100, 1000);
      const b2 = calculateBackoff(2, 100, 1000);

      expect(b0).toBeGreaterThanOrEqual(100);
      expect(b1).toBeGreaterThanOrEqual(200);
      expect(b2).toBeGreaterThanOrEqual(400);
      expect(b2).toBeLessThanOrEqual(1250);
    });
  });

  describe("getProviderPriorityList", () => {
    it("defaults to gemini primary with local permanent fallback", () => {
      delete process.env.AI_PRIMARY_PROVIDER;
      const list = getProviderPriorityList();
      expect(list[0]).toBe("gemini");
      expect(list[list.length - 1]).toBe("local");
    });

    it("respects custom AI_PRIMARY_PROVIDER", () => {
      process.env.AI_PRIMARY_PROVIDER = "groq";
      const list = getProviderPriorityList();
      expect(list[0]).toBe("groq");
      expect(list[list.length - 1]).toBe("local");
    });

    it("disables fallbacks when AI_FALLBACK_ENABLED=false", () => {
      process.env.AI_PRIMARY_PROVIDER = "cerebras";
      process.env.AI_FALLBACK_ENABLED = "false";
      const list = getProviderPriorityList();
      expect(list).toEqual(["cerebras", "local"]);
    });
  });

  describe("Provider Health Tracking", () => {
    it("tracks successes and resets failure count", () => {
      recordFailure("groq", "Temporary timeout");
      expect(getProviderHealth("groq").failureCount).toBeGreaterThan(0);

      recordSuccess("groq");
      const health = getProviderHealth("groq");
      expect(health.isHealthy).toBe(true);
      expect(health.failureCount).toBe(0);
      expect(health.totalSuccess).toBeGreaterThan(0);
    });

    it("marks provider unhealthy on authentication failure", () => {
      recordFailure("together", "Auth error: HTTP 401", true);
      const health = getProviderHealth("together");
      expect(health.isHealthy).toBe(false);
      expect(health.lastError).toContain("Auth error");
    });
  });

  describe("recommendPosesLocally (Zero-Cost Deterministic Engine)", () => {
    it("returns relevant poses for gender and category keywords", () => {
      const result = recommendPosesLocally("women traditional ethnic festival diwali saree");
      expect(result.poses.length).toBeGreaterThan(0);
      expect(result.aiAvailable).toBe(false);
      expect(result.provider).toBe("local");
      expect(result.fallback).toBe(true);
      expect(result.reasoning).toBeDefined();
    });

    it("falls back to featured poses when query is arbitrary", () => {
      const result = recommendPosesLocally("xyzabcqwerty nonexistent query");
      expect(result.poses.length).toBeGreaterThan(0);
      expect(result.poses.every((p) => p.featured || p.trending)).toBe(true);
    });
  });

  describe("recommendPoses (Multi-Provider Orchestrator with Mocks)", () => {
    it("falls back cleanly to local engine when no API keys are present", async () => {
      delete process.env.GEMINI_API_KEY;
      delete process.env.GROQ_API_KEY;
      delete process.env.OPENROUTER_API_KEY;
      delete process.env.CEREBRAS_API_KEY;
      delete process.env.TOGETHER_API_KEY;

      const result = await recommendPoses({ userQuery: "men corporate business headshot" });
      expect(result.provider).toBe("local");
      expect(result.fallback).toBe(true);
      expect(result.poses.length).toBeGreaterThan(0);
    });

    it("uses mocked primary provider and falls back to secondary when primary fails", async () => {
      process.env.GEMINI_API_KEY = "test-gemini-key";
      process.env.GROQ_API_KEY = "test-groq-key";

      // Mock global fetch: Gemini returns 429 (rate limit), Groq returns valid JSON
      const mockFetch = vi.fn()
        .mockImplementationOnce(() =>
          Promise.resolve(new Response(JSON.stringify({ error: "Quota exceeded" }), { status: 429 }))
        )
        .mockImplementationOnce(() =>
          Promise.resolve(
            new Response(
              JSON.stringify({
                choices: [
                  {
                    message: {
                      content: JSON.stringify({
                        reasoning: "Groq selected optimal seated poses.",
                        poseIds: [POSES[0].id, POSES[1].id, POSES[2].id],
                      }),
                    },
                  },
                ],
              }),
              { status: 200 }
            )
          )
        );

      globalThis.fetch = mockFetch;

      const result = await recommendPoses({ userQuery: "sitting relaxed poses" });
      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(result.provider).toBe("groq");
      expect(result.aiAvailable).toBe(true);
      expect(result.fallback).toBe(false);
      expect(result.poses.length).toBe(3);
    });
  });
});
