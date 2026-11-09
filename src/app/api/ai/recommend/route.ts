/**
 * route.ts — Production-Grade AI Pose Recommendation API Endpoint
 *
 * Server-side endpoint executing multi-provider AI pose matching with
 * Zod request validation, safe IP rate limiting, prompt sanitization,
 * and secure diagnostic health reporting.
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { POSES } from "@/data/poses";
import { recommendPoses, getAllProviderHealth } from "@/lib/ai/provider";
import { checkRateLimit } from "@/lib/ai/rateLimiter";
import { sanitizeErrorMessage } from "@/lib/ai/sanitizer";

// ── Zod Request Validation Schema ───────────────────────────────────────────

const recommendRequestSchema = z.object({
  userQuery: z
    .string({ required_error: "userQuery is required" })
    .trim()
    .min(1, "userQuery cannot be empty")
    .max(500, "Query exceeds maximum limit of 500 characters"),
  limit: z.number().int().min(1).max(12).optional().default(8),
  occasion: z.string().max(100).optional(),
  outfit: z.string().max(100).optional(),
  location: z.string().max(100).optional(),
  mood: z.string().max(100).optional(),
  style: z.string().max(100).optional(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  cameraAngle: z.string().max(50).optional(),
  lighting: z.string().max(50).optional(),
  groupSize: z.enum(["solo", "couple", "group"]).optional(),
  festivalSlug: z.string().max(100).optional(),
});

// ── POST Handler: Recommendation Generation ─────────────────────────────────

export async function POST(request: NextRequest) {
  // 1. Rate Limiting Check (15 req/min per verified client IP)
  const rateLimitResult = await checkRateLimit(request, 15, 60);
  if (!rateLimitResult.success) {
    const retryAfterSec = Math.max(1, Math.ceil((rateLimitResult.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      { error: "Too many recommendation requests. Please try again in a few moments." },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSec),
          "X-RateLimit-Limit": String(rateLimitResult.limit),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  // 2. Request Payload Validation with Zod
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const parseResult = recommendRequestSchema.safeParse(body);
  if (!parseResult.success) {
    const firstIssue = parseResult.error.issues[0]?.message || "Validation failed";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const payload = parseResult.data;

  // 3. Multi-Provider Recommendation Execution
  try {
    const result = await recommendPoses(payload);

    return NextResponse.json({
      poses: result.poses,
      reasoning: result.reasoning,
      aiAvailable: result.aiAvailable,
      fallback: result.fallback,
      provider: result.provider,
      festivalSuggestion: result.festivalSuggestion,
      durationMs: result.durationMs,
      modelId: result.modelId,
    });
  } catch (err) {
    const safeError = sanitizeErrorMessage(err);
    return NextResponse.json(
      { error: safeError },
      { status: 500 }
    );
  }
}

// ── GET Handler: Safe Diagnostic & Health Monitoring ────────────────────────

export async function GET() {
  const healthList = getAllProviderHealth();

  // Strip sensitive internal URLs or error secrets before returning diagnostics
  const safeProviders = healthList.map((h) => ({
    name: h.name,
    isHealthy: h.isHealthy,
    circuitState: h.circuitState,
    failureCount: h.failureCount,
    totalRequests: h.totalRequests,
    totalSuccess: h.totalSuccess,
    avgLatencyMs: h.avgLatencyMs,
    hasLastError: Boolean(h.lastError),
  }));

  const hasConfiguredProvider = Boolean(
    process.env.GEMINI_API_KEY ||
    process.env.GROQ_API_KEY ||
    process.env.OPENROUTER_API_KEY ||
    process.env.CEREBRAS_API_KEY ||
    process.env.TOGETHER_API_KEY
  );

  return NextResponse.json({
    status: "ok",
    aiAvailable: hasConfiguredProvider,
    cataloguePoseCount: POSES.length,
    providers: safeProviders,
  }, {
    headers: {
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
