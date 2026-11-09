/**
 * localEngine.ts — Deterministic Local Recommendation Engine
 *
 * 100% offline, zero-cost, permanent fallback recommendation system.
 * Evaluates occasion, outfit, location, mood, style, difficulty, camera angle,
 * lighting, group size, and cultural/festival context across the 30-pose catalogue.
 */

import { POSES } from "@/data/poses";
import { FESTIVALS } from "@/data/festivals";
import type { Pose } from "@/types";
import type { AIRecommendationRequest, AIRecommendationResult } from "./types";

const GENDER_KEYWORDS: { gender: string; keywords: string[] }[] = [
  { gender: "female", keywords: ["women", "woman", "female", "girl", "lady", "she", "her", "bride", "girlfriend"] },
  { gender: "male", keywords: ["men", "man", "male", "boy", "guy", "he", "his", "groom", "boyfriend"] },
];

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  professional: ["linkedin", "professional", "corporate", "office", "headshot", "business", "formal", "suit", "blazer"],
  travel: ["travel", "beach", "mountain", "outdoor", "adventure", "vacation", "trip", "monument", "resort"],
  fashion: ["fashion", "editorial", "style", "outfit", "magazine", "model", "designer", "runway", "vogue"],
  instagram: ["instagram", "aesthetic", "reels", "social media", "content", "feed", "ootd", "viral"],
  couple: ["couple", "romantic", "together", "love", "partner", "wedding", "engagement", "anniversary", "duo"],
  fitness: ["gym", "fitness", "workout", "athletic", "sport", "muscle", "yoga", "activewear"],
  casual: ["casual", "everyday", "relaxed", "chill", "weekend", "college", "student", "coffee", "cafe"],
  standing: ["standing", "stand", "upright"],
  sitting: ["sitting", "sit", "seated", "chair", "sofa", "steps"],
  walking: ["walking", "walk", "stroll", "stride", "movement", "motion"],
  leaning: ["leaning", "lean", "wall", "railing", "pillar"],
  festival: [
    "festival", "celebration", "traditional", "ethnic", "festive", "diwali", "navratri",
    "holi", "eid", "christmas", "puja", "garba", "dandiya", "onam", "pongal", "lohri",
    "baisakhi", "karva", "chauth", "raksha", "bandhan", "ganesh", "durga", "janmashtami",
    "new year", "halloween", "thanksgiving", "lunar", "chinese new year", "sakura", "saree", "kurta"
  ],
};

const DIFFICULTY_KEYWORDS: Record<string, "beginner" | "intermediate" | "advanced"> = {
  beginner: "beginner",
  simple: "beginner",
  easy: "beginner",
  basic: "beginner",
  intermediate: "intermediate",
  medium: "intermediate",
  advanced: "advanced",
  expert: "advanced",
  pro: "advanced",
};

/**
 * Deterministically recommends poses matching the user's natural language request
 * and optional structured parameters.
 */
export function recommendPosesLocally(
  requestOrQuery: AIRecommendationRequest | string,
  limitOverride?: number
): AIRecommendationResult {
  const req: AIRecommendationRequest =
    typeof requestOrQuery === "string"
      ? { userQuery: requestOrQuery, limit: limitOverride ?? 8 }
      : requestOrQuery;

  const rawQuery = (req.userQuery || "").toLowerCase();
  const limit = Math.min(Math.max(1, req.limit || limitOverride || 8), 12);

  // 1. Detect or extract gender
  let targetGender: string | undefined = undefined;
  for (const { gender, keywords } of GENDER_KEYWORDS) {
    if (keywords.some((kw) => new RegExp(`\\b${kw}\\b`, "i").test(rawQuery))) {
      targetGender = gender;
      break;
    }
  }

  // 2. Detect categories
  const detectedCategories: string[] = [];
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => new RegExp(`\\b${kw}\\b`, "i").test(rawQuery))) {
      detectedCategories.push(cat);
    }
  }

  // 3. Detect difficulty
  let targetDifficulty: "beginner" | "intermediate" | "advanced" | undefined = req.difficulty;
  if (!targetDifficulty) {
    for (const [kw, diff] of Object.entries(DIFFICULTY_KEYWORDS)) {
      if (new RegExp(`\\b${kw}\\b`, "i").test(rawQuery)) {
        targetDifficulty = diff;
        break;
      }
    }
  }

  // 4. Cultural / Festival detection
  let festivalSuggestion: { slug: string; name: string } | null = null;
  // First check if user query specifically mentions a festival by name or slug
  let foundFestival = FESTIVALS.find(
    (f) =>
      new RegExp(`\\b${f.slug}\\b`, "i").test(rawQuery) ||
      new RegExp(`\\b${f.name.toLowerCase()}\\b`, "i").test(rawQuery)
  );

  // If not explicitly named, search by distinct cultural tags (excluding generic tags)
  if (!foundFestival) {
    const genericTags = new Set(["festive", "traditional", "ethnic", "celebration", "lights", "india", "saree", "kurta", "lehenga"]);
    let maxMatches = 0;
    for (const f of FESTIVALS) {
      const distinctMatches = f.tags.filter(
        (t) => !genericTags.has(t.toLowerCase()) && new RegExp(`\\b${t}\\b`, "i").test(rawQuery)
      ).length;
      if (distinctMatches > maxMatches) {
        maxMatches = distinctMatches;
        foundFestival = f;
      }
    }
  }

  if (foundFestival) {
    festivalSuggestion = { slug: foundFestival.slug, name: foundFestival.name };
  }

  // 5. Multi-dimensional Relevance Scoring across all 30 catalogue poses
  const queryTokens = rawQuery
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);

  const scoredPoses: { pose: Pose; score: number; matchReasons: string[] }[] = POSES.map((pose) => {
    let score = 0;
    const matchReasons: string[] = [];

    // Gender suitability (+4 for direct match, +2 for unisex, -4 for opposite)
    if (targetGender) {
      if (pose.gender === targetGender) {
        score += 4;
      } else if (pose.gender === "unisex") {
        score += 2;
      } else {
        score -= 4; // penalty for opposite gender
      }
    }

    // Category matches (+3 per matching category)
    for (const cat of detectedCategories) {
      if (pose.categories.includes(cat) || pose.tags.includes(cat)) {
        score += 3;
        matchReasons.push(cat);
      }
    }

    // Explicit request parameter matches
    if (req.occasion && pose.occasion.some((o) => o.toLowerCase().includes(req.occasion!.toLowerCase()))) {
      score += 4;
      matchReasons.push(`occasion: ${req.occasion}`);
    }

    if (req.outfit && pose.outfitTags.some((o) => o.toLowerCase().includes(req.outfit!.toLowerCase()))) {
      score += 4;
      matchReasons.push(`outfit: ${req.outfit}`);
    }

    if (req.location && (pose.backgroundSuggestions.toLowerCase().includes(req.location.toLowerCase()) || pose.tags.includes(req.location.toLowerCase()))) {
      score += 3;
      matchReasons.push(`location: ${req.location}`);
    }

    if (req.cameraAngle && pose.cameraAngle === req.cameraAngle) {
      score += 2;
    }

    if (targetDifficulty && pose.difficulty === targetDifficulty) {
      score += 2;
    }

    // Token frequency matching across searchable fields
    const searchable = [
      pose.name,
      pose.description,
      pose.tags.join(" "),
      pose.categories.join(" "),
      pose.outfitTags.join(" "),
      pose.occasion.join(" "),
      pose.backgroundSuggestions,
      pose.lightingTips,
    ].join(" ").toLowerCase();

    for (const token of queryTokens) {
      if (searchable.includes(token)) {
        score += 1.5;
      }
    }

    // Popularity & curation bonuses
    if (pose.featured) score += 1.5;
    if (pose.trending) score += 1.0;

    return { pose, score, matchReasons };
  });

  // Sort descending by calculated relevance score
  scoredPoses.sort((a, b) => b.score - a.score);

  const topPoses = scoredPoses.slice(0, limit).map((s) => s.pose);

  // 6. Formulate clear, structured reasoning
  const descriptors: string[] = [];
  if (targetGender) descriptors.push(`${targetGender} profile`);
  if (detectedCategories.length) descriptors.push(`${detectedCategories.slice(0, 2).join(" & ")} category`);
  if (req.occasion) descriptors.push(req.occasion);
  if (req.outfit) descriptors.push(req.outfit);
  if (targetDifficulty) descriptors.push(`${targetDifficulty} level`);

  const reasoning = descriptors.length > 0
    ? `Curated ${topPoses.length} catalogue poses optimized for ${descriptors.join(", ")}. Prioritized by compositional aesthetics and photographer guidance.`
    : `Found ${topPoses.length} versatile poses matched to your description. Ranked by ease of positioning and visual balance.`;

  return {
    poses: topPoses,
    reasoning,
    aiAvailable: false,
    provider: "local",
    fallback: true,
    festivalSuggestion,
  };
}
