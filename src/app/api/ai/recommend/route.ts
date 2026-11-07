import { NextRequest, NextResponse } from "next/server";
import { POSES } from "@/data/poses";
import { recommendPoses, getAllProviderHealth } from "@/lib/ai/provider";

// Rate limiting (in-memory per IP, 10 requests per minute)
const requestCounts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const limit = requestCounts.get(ip);
  if (!limit || now > limit.resetAt) {
    requestCounts.set(ip, { count: 1, resetAt: now + 60000 });
    return true;
  }
  if (limit.count >= 10) return false;
  limit.count++;
  return true;
}

export async function POST(request: NextRequest) {
  // Rate limiting check
  const ip = request.headers.get("x-forwarded-for") || "unknown";
  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const { userQuery, limit = 8 } = body;

    if (!userQuery || typeof userQuery !== "string") {
      return NextResponse.json({ error: "userQuery is required" }, { status: 400 });
    }

    if (userQuery.length > 500) {
      return NextResponse.json({ error: "Query too long (max 500 characters)" }, { status: 400 });
    }

    const trimmedQuery = userQuery.trim();
    const result = await recommendPoses({
      userQuery: trimmedQuery,
      limit: Math.min(limit, 12),
    });

    return NextResponse.json({
      poses: result.poses,
      reasoning: result.reasoning,
      aiAvailable: result.aiAvailable,
      fallback: result.fallback,
      provider: result.provider,
      festivalSuggestion: result.festivalSuggestion,
      durationMs: result.durationMs,
    });
  } catch (err) {
    console.error("AI recommendation route error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET() {
  const health = getAllProviderHealth();
  const hasConfiguredProvider = !!(
    process.env.GEMINI_API_KEY ||
    process.env.GROQ_API_KEY ||
    process.env.OPENROUTER_API_KEY ||
    process.env.CEREBRAS_API_KEY ||
    process.env.TOGETHER_API_KEY
  );

  return NextResponse.json({
    status: "ok",
    aiAvailable: hasConfiguredProvider,
    poseCount: POSES.length,
    providers: health,
  });
}
