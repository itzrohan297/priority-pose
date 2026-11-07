import { NextRequest, NextResponse } from "next/server";
import { POSES, searchPoses, filterPoses } from "@/data/poses";
import { searchFestivals } from "@/data/festivals";
import type { Pose } from "@/types";

// Rate limiting (simple in-memory, use Redis in production)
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

// Local fallback recommendation engine
function localRecommend(userQuery: string, limit: number = 8): { poses: Pose[]; reasoning: string } {
  const q = userQuery.toLowerCase();

  // Extract keywords for filtering
  const genderKeywords = {
    male: ["men", "man", "male", "boy", "guy", "he", "his", "groom", "boyfriend"],
    female: ["women", "woman", "female", "girl", "lady", "she", "her", "bride", "girlfriend"],
  };

  const categoryKeywords: Record<string, string[]> = {
    professional: ["linkedin", "professional", "corporate", "office", "headshot", "business", "formal"],
    travel: ["travel", "beach", "mountain", "outdoor", "adventure", "vacation", "trip"],
    fashion: ["fashion", "editorial", "style", "outfit", "magazine", "model", "designer"],
    instagram: ["instagram", "aesthetic", "reels", "social media", "content", "feed", "ootd"],
    couple: ["couple", "romantic", "together", "love", "partner", "wedding", "engagement"],
    fitness: ["gym", "fitness", "workout", "athletic", "sport", "muscle", "yoga"],
    casual: ["casual", "everyday", "relaxed", "chill", "weekend", "college", "student"],
    standing: ["standing", "stand"],
    sitting: ["sitting", "sit", "seated"],
    walking: ["walking", "walk", "stroll"],
    // Festival keywords
    festival: ["festival", "celebration", "traditional", "ethnic", "festive", "diwali", "navratri",
      "holi", "eid", "christmas", "puja", "garba", "dandiya", "onam", "pongal", "lohri",
      "baisakhi", "karva", "chauth", "raksha", "bandhan", "ganesh", "durga", "janmashtami",
      "new year", "halloween", "thanksgiving", "lunar", "chinese new year", "sakura", "hanami"],
  };

  const difficultyKeywords: Record<string, string[]> = {
    beginner: ["beginner", "simple", "easy", "basic", "first time"],
    intermediate: ["intermediate", "medium"],
    advanced: ["advanced", "professional", "expert", "model"],
  };

  // Detect gender preference
  let gender: string | undefined;
  for (const [g, keywords] of Object.entries(genderKeywords)) {
    if (keywords.some((kw) => q.includes(kw))) {
      gender = g;
      break;
    }
  }

  // Detect categories
  const detectedCategories: string[] = [];
  for (const [cat, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some((kw) => q.includes(kw))) {
      detectedCategories.push(cat);
    }
  }

  // Detect difficulty
  let difficulty: string | undefined;
  for (const [diff, keywords] of Object.entries(difficultyKeywords)) {
    if (keywords.some((kw) => q.includes(kw))) {
      difficulty = diff;
      break;
    }
  }

  // Search by text first
  let results = searchPoses(userQuery);

  // If no text match or very few results, use all poses
  if (results.length < 4) {
    results = POSES;
  }

  // Apply detected filters
  results = filterPoses(results, {
    gender: gender,
    difficulty: difficulty,
    category: detectedCategories[0],
  });

  // If category filter returns nothing, fall back to text search
  if (results.length === 0) {
    results = searchPoses(userQuery);
    if (results.length === 0) results = POSES.filter((p) => p.featured);
  }

  // Sort by relevance (featured + trending first)
  results.sort((a, b) => {
    let scoreA = 0, scoreB = 0;
    if (a.featured) scoreA += 2;
    if (a.trending) scoreA += 1;
    if (b.featured) scoreB += 2;
    if (b.trending) scoreB += 1;
    return scoreB - scoreA;
  });

  const selected = results.slice(0, limit);

  // Build reasoning
  const parts: string[] = [];
  if (gender) parts.push(`${gender} poses`);
  if (detectedCategories.length) parts.push(`${detectedCategories.join(", ")} category`);
  if (difficulty) parts.push(`${difficulty} level`);

  const reasoning = parts.length > 0
    ? `Found ${selected.length} poses matching ${parts.join(", ")}. Results are sorted by featured and trending status.`
    : `Found ${selected.length} poses based on your search query. Here are the top results sorted by relevance.`;

  return { poses: selected, reasoning };
}

// ── Shared prompt builder ─────────────────────────────────────────────────────
function buildPosePrompt(userQuery: string, limit: number): string {
  const poseSummary = POSES.map((p) => ({
    id: p.id, name: p.name, gender: p.gender,
    categories: p.categories, outfitTags: p.outfitTags,
    occasion: p.occasion, difficulty: p.difficulty, tags: p.tags,
  }));
  return `You are a photography pose recommendation expert. A user is looking for poses with this request:

"${userQuery}"

Available pose catalogue:
${JSON.stringify(poseSummary, null, 2)}

Return ONLY valid JSON:
{"reasoning": "1-2 sentence explanation", "poseIds": ["pose-001", ...]}

Rules:
- Only use IDs from the catalogue. Do not invent IDs.
- Return at most ${limit} IDs ordered by relevance.
- Consider gender, outfit, occasion, category, tags.`;
}

function parsePoseResponse(
  text: string,
  userQuery: string,
  limit: number
): { poses: Pose[]; reasoning: string; aiAvailable: boolean } {
  let parsed: { reasoning?: string; poseIds?: string[] } = {};
  try {
    // Strip potential markdown fences
    const clean = text.replace(/```json?\n?/gi, "").replace(/```/g, "").trim();
    parsed = JSON.parse(clean);
  } catch { /* use empty */ }

  const poseIds = parsed.poseIds || [];
  const poses = poseIds
    .map((id: string) => POSES.find((p) => p.id === id))
    .filter(Boolean) as Pose[];

  if (poses.length < 3) {
    const local = localRecommend(userQuery, limit);
    return {
      poses: [...poses, ...local.poses.filter((p) => !poses.some((pp) => pp.id === p.id))].slice(0, limit),
      reasoning: parsed.reasoning || local.reasoning,
      aiAvailable: true,
    };
  }
  return {
    poses: poses.slice(0, limit),
    reasoning: parsed.reasoning || `Found ${poses.length} poses matching your request.`,
    aiAvailable: true,
  };
}

// ── Gemini provider ───────────────────────────────────────────────────────────
async function tryGemini(userQuery: string, limit: number): Promise<{ poses: Pose[]; reasoning: string; aiAvailable: boolean } | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: buildPosePrompt(userQuery, limit) }] }],
          generationConfig: { responseMimeType: "application/json", maxOutputTokens: 1024 },
        }),
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      // 429 = quota exhausted — try next provider
      if (response.status === 429 || response.status === 503) return null;
      throw new Error(`Gemini ${response.status}: ${errText.slice(0, 200)}`);
    }
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    return parsePoseResponse(text, userQuery, limit);
  } catch (err) {
    console.error("Gemini provider error:", err);
    return null;
  }
}

// ── Groq provider (free tier — llama3-8b-8192) ────────────────────────────────
async function tryGroq(userQuery: string, limit: number): Promise<{ poses: Pose[]; reasoning: string; aiAvailable: boolean } | null> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "llama3-8b-8192",
        messages: [{ role: "user", content: buildPosePrompt(userQuery, limit) }],
        max_tokens: 1024,
        temperature: 0.2,
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      if (response.status === 429 || response.status === 503) return null;
      throw new Error(`Groq ${response.status}`);
    }
    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "{}";
    return parsePoseResponse(text, userQuery, limit);
  } catch (err) {
    console.error("Groq provider error:", err);
    return null;
  }
}

// ── OpenRouter provider (free models) ────────────────────────────────────────
async function tryOpenRouter(userQuery: string, limit: number): Promise<{ poses: Pose[]; reasoning: string; aiAvailable: boolean } | null> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return null;
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
        "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
        "X-Title": "Priority Pose",
      },
      body: JSON.stringify({
        model: "mistralai/mistral-7b-instruct:free",
        messages: [{ role: "user", content: buildPosePrompt(userQuery, limit) }],
        max_tokens: 1024,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "{}";
    return parsePoseResponse(text, userQuery, limit);
  } catch (err) {
    console.error("OpenRouter provider error:", err);
    return null;
  }
}

// ── Provider chain — tries each in order until one succeeds ──────────────────
async function aiRecommend(userQuery: string, limit: number): Promise<{
  poses: Pose[];
  reasoning: string;
  aiAvailable: boolean;
  provider?: string;
}> {
  // Try Gemini first
  const geminiResult = await tryGemini(userQuery, limit);
  if (geminiResult) return { ...geminiResult, provider: "gemini" };

  // Try Groq
  const groqResult = await tryGroq(userQuery, limit);
  if (groqResult) return { ...groqResult, provider: "groq" };

  // Try OpenRouter
  const openRouterResult = await tryOpenRouter(userQuery, limit);
  if (openRouterResult) return { ...openRouterResult, provider: "openrouter" };

  // All providers exhausted — use local
  const local = localRecommend(userQuery, limit);
  return { ...local, aiAvailable: false, provider: "local" };
}

// Festival query detector
function isFestivalQuery(q: string): boolean {
  const festivalKeywords = [
    "festival", "diwali", "navratri", "holi", "eid", "ganesh", "onam", "pongal",
    "baisakhi", "lohri", "durga puja", "janmashtami", "christmas", "halloween",
    "new year", "valentine", "chinese new year", "lunar new year", "thanksgiving",
    "sakura", "hanami", "oktoberfest", "songkran", "teej", "chhath", "karva chauth",
    "raksha bandhan", "makar sankranti", "uttarayan", "saraswati", "dussehra",
    "celebration", "festive", "ethnic", "traditional indian", "garba", "dandiya",
  ];
  return festivalKeywords.some((kw) => q.toLowerCase().includes(kw));
}

export async function POST(request: NextRequest) {
  // Rate limiting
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
    const result = await aiRecommend(trimmedQuery, Math.min(limit, 12));

    // Supplement with festival context if this is a festival query
    let festivalSuggestion: { slug: string; name: string } | null = null;
    if (isFestivalQuery(trimmedQuery)) {
      const matchingFestivals = searchFestivals(trimmedQuery);
      if (matchingFestivals.length > 0) {
        festivalSuggestion = { slug: matchingFestivals[0].slug, name: matchingFestivals[0].name };
      }
    }

    return NextResponse.json({
      poses: result.poses,
      reasoning: result.reasoning,
      aiAvailable: result.aiAvailable,
      fallback: !result.aiAvailable,
      festivalSuggestion,
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    status: "ok",
    aiAvailable: !!process.env.GEMINI_API_KEY,
    poseCount: POSES.length,
  });
}
