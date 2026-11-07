import { describe, it, expect } from "vitest";
import {
  FESTIVALS,
  getFestivalBySlug,
  getFeaturedFestivals,
  getFestivalsByMonth,
  getFestivalsByRegion,
  getFestivalsByCategory,
  searchFestivals,
} from "../../src/data/festivals";

describe("Festival Data", () => {
  it("should have 20 or more festivals", () => {
    expect(FESTIVALS.length).toBeGreaterThanOrEqual(20);
  });

  it("each festival should have required fields", () => {
    for (const festival of FESTIVALS) {
      expect(festival.id).toBeTruthy();
      expect(festival.slug).toBeTruthy();
      expect(festival.name).toBeTruthy();
      expect(festival.description).toBeTruthy();
      expect(Array.isArray(festival.region)).toBe(true);
      expect(festival.region.length).toBeGreaterThan(0);
      expect(Array.isArray(festival.category)).toBe(true);
      expect(festival.category.length).toBeGreaterThan(0);
      expect(Array.isArray(festival.poses)).toBe(true);
      expect(festival.poses.length).toBeGreaterThan(0);
      expect(Array.isArray(festival.outfitRecommendations)).toBe(true);
      expect(festival.outfitRecommendations.length).toBeGreaterThan(0);
      expect(festival.dateInfo).toBeTruthy();
      expect(typeof festival.dateInfo.isVariable).toBe("boolean");
      expect(festival.dateInfo.note).toBeTruthy();
    }
  });

  it("slugs should be unique", () => {
    const slugs = FESTIVALS.map((f) => f.slug);
    const unique = new Set(slugs);
    expect(unique.size).toBe(slugs.length);
  });

  it("IDs should be unique", () => {
    const ids = FESTIVALS.map((f) => f.id);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });

  it("all pose IDs within a festival should be unique", () => {
    for (const festival of FESTIVALS) {
      const poseIds = festival.poses.map((p) => p.id);
      const unique = new Set(poseIds);
      expect(unique.size).toBe(poseIds.length);
    }
  });

  it("outfit genders should be valid", () => {
    const validGenders = ["male", "female", "unisex"];
    for (const festival of FESTIVALS) {
      for (const outfit of festival.outfitRecommendations) {
        expect(validGenders).toContain(outfit.gender);
      }
    }
  });

  it("pose genders should be valid", () => {
    const validGenders = ["male", "female", "unisex", "couple", "group"];
    for (const festival of FESTIVALS) {
      for (const pose of festival.poses) {
        expect(validGenders).toContain(pose.gender);
      }
    }
  });
});

describe("getFestivalBySlug", () => {
  it("should return Diwali by slug", () => {
    const festival = getFestivalBySlug("diwali");
    expect(festival).toBeDefined();
    expect(festival?.name).toBe("Diwali");
  });

  it("should return Christmas by slug", () => {
    const festival = getFestivalBySlug("christmas");
    expect(festival).toBeDefined();
    expect(festival?.name).toBe("Christmas");
  });

  it("should return undefined for unknown slug", () => {
    const festival = getFestivalBySlug("nonexistent-festival");
    expect(festival).toBeUndefined();
  });
});

describe("getFeaturedFestivals", () => {
  it("should return only featured festivals", () => {
    const featured = getFeaturedFestivals();
    expect(featured.length).toBeGreaterThan(0);
    featured.forEach((f) => expect(f.featured).toBe(true));
  });
});

describe("getFestivalsByMonth", () => {
  it("should return festivals for October (Diwali, Navratri)", () => {
    const results = getFestivalsByMonth(10);
    expect(results.length).toBeGreaterThan(0);
    const names = results.map((f) => f.slug);
    expect(names).toContain("diwali");
  });

  it("should return Christmas in December", () => {
    const results = getFestivalsByMonth(12);
    expect(results.length).toBeGreaterThan(0);
    const slugs = results.map((f) => f.slug);
    expect(slugs).toContain("christmas");
  });
});

describe("getFestivalsByRegion", () => {
  it("should return India-specific festivals for india-north region", () => {
    const results = getFestivalsByRegion("india-north");
    expect(results.length).toBeGreaterThan(0);
    results.forEach((f) => expect(f.region).toContain("india-north"));
  });

  it("should return global festivals for global region", () => {
    const results = getFestivalsByRegion("global");
    expect(results.length).toBeGreaterThan(0);
  });
});

describe("getFestivalsByCategory", () => {
  it("should return religious festivals", () => {
    const results = getFestivalsByCategory("religious");
    expect(results.length).toBeGreaterThan(0);
    results.forEach((f) => expect(f.category).toContain("religious"));
  });

  it("should return cultural festivals", () => {
    const results = getFestivalsByCategory("cultural");
    expect(results.length).toBeGreaterThan(0);
    results.forEach((f) => expect(f.category).toContain("cultural"));
  });
});

describe("searchFestivals", () => {
  it("should find Diwali by name", () => {
    const results = searchFestivals("diwali");
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].slug).toBe("diwali");
  });

  it("should find festivals by tag", () => {
    const results = searchFestivals("garba");
    expect(results.length).toBeGreaterThan(0);
  });

  it("should find festivals by country", () => {
    const results = searchFestivals("India");
    expect(results.length).toBeGreaterThan(0);
  });

  it("should return empty array for nonsense query", () => {
    const results = searchFestivals("xyznonexistentfestival999abc");
    expect(results).toEqual([]);
  });

  it("should be case insensitive", () => {
    const lower = searchFestivals("christmas");
    const upper = searchFestivals("CHRISTMAS");
    expect(lower.length).toBe(upper.length);
    expect(lower.length).toBeGreaterThan(0);
  });
});
