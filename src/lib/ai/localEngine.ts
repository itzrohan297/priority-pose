/**
 * localEngine.ts — Deterministic Local Recommendation Engine
 *
 * 100% offline, zero-cost, permanent fallback recommendation system.
 * Uses keyword extraction, metadata filtering, and relevance ranking.
 */

import { POSES, searchPoses, filterPoses } from "@/data/poses";
import type { Pose } from "@/types";
import type { AIRecommendationResult } from "./types";

const GENDER_KEYWORDS = {
  male: ["men", "man", "male", "boy", "guy", "he", "his", "groom", "boyfriend"],
  female: ["women", "woman", "female", "girl", "lady", "she", "her", "bride", "girlfriend"],
};

const CATEGORY_KEYWORDS: Record<string, string[]> = {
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
  festival: [
    "festival", "celebration", "traditional", "ethnic", "festive", "diwali", "navratri",
    "holi", "eid", "christmas", "puja", "garba", "dandiya", "onam", "pongal", "lohri",
    "baisakhi", "karva", "chauth", "raksha", "bandhan", "ganesh", "durga", "janmashtami",
    "new year", "halloween", "thanksgiving", "lunar", "chinese new year", "sakura", "hanami"
  ],
};

const DIFFICULTY_KEYWORDS: Record<string, string[]> = {
  beginner: ["beginner", "simple", "easy", "basic", "first time"],
  intermediate: ["intermediate", "medium"],
  advanced: ["advanced", "professional", "expert", "model"],
};

/**
 * Deterministically recommends poses matching the user's natural language request.
 */
export function recommendPosesLocally(userQuery: string, limit = 8): AIRecommendationResult {
  const q = (userQuery || "").toLowerCase().trim();

  // 1. Detect gender preference
  let gender: string | undefined;
  for (const [g, keywords] of Object.entries(GENDER_KEYWORDS)) {
    if (keywords.some((kw) => q.includes(kw))) {
      gender = g;
      break;
    }
  }

  // 2. Detect categories
  const detectedCategories: string[] = [];
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => q.includes(kw))) {
      detectedCategories.push(cat);
    }
  }

  // 3. Detect difficulty
  let difficulty: string | undefined;
  for (const [diff, keywords] of Object.entries(DIFFICULTY_KEYWORDS)) {
    if (keywords.some((kw) => q.includes(kw))) {
      difficulty = diff;
      break;
    }
  }

  // 4. Initial retrieval: search by query text
  let results = searchPoses(userQuery);

  // If text match yields few results, fall back to entire catalogue before filtering
  if (results.length < 4) {
    results = POSES;
  }

  // 5. Apply detected metadata filters
  results = filterPoses(results, {
    gender: gender,
    difficulty: difficulty,
    category: detectedCategories[0],
  });

  // If filters resulted in 0 poses, fall back to search results or featured poses
  if (results.length === 0) {
    results = searchPoses(userQuery);
    if (results.length === 0) {
      results = POSES.filter((p) => p.featured);
    }
  }

  // 6. Sort by relevance (featured + trending first)
  results.sort((a, b) => {
    let scoreA = 0;
    let scoreB = 0;
    if (a.featured) scoreA += 2;
    if (a.trending) scoreA += 1;
    if (b.featured) scoreB += 2;
    if (b.trending) scoreB += 1;
    return scoreB - scoreA;
  });

  const selected = results.slice(0, Math.min(limit, 12));

  // 7. Formulate clear deterministic reasoning
  const parts: string[] = [];
  if (gender) parts.push(`${gender} poses`);
  if (detectedCategories.length) parts.push(`${detectedCategories.join(", ")} category`);
  if (difficulty) parts.push(`${difficulty} level`);

  const reasoning = parts.length > 0
    ? `Curated ${selected.length} poses matching ${parts.join(", ")}. Prioritized by aesthetic ranking and popularity.`
    : `Found ${selected.length} poses based on your search query. Ranked by relevance and difficulty.`;

  return {
    poses: selected,
    reasoning,
    aiAvailable: false,
    provider: "local",
    fallback: true,
  };
}
