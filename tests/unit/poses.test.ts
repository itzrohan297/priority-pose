import { describe, it, expect } from "vitest";
import { searchPoses, filterPoses, getPoseBySlug, getFeaturedPoses, getTrendingPoses, POSES } from "../../src/data/poses";

describe("Pose Data", () => {
  it("should have 30 or more poses", () => {
    expect(POSES.length).toBeGreaterThanOrEqual(30);
  });

  it("each pose should have required fields", () => {
    for (const pose of POSES) {
      expect(pose.id).toBeTruthy();
      expect(pose.slug).toBeTruthy();
      expect(pose.name).toBeTruthy();
      expect(pose.description).toBeTruthy();
      expect(["male", "female", "unisex"]).toContain(pose.gender);
      expect(["beginner", "intermediate", "advanced"]).toContain(pose.difficulty);
      expect(Array.isArray(pose.categories)).toBe(true);
      expect(Array.isArray(pose.stepByStep)).toBe(true);
      expect(pose.stepByStep.length).toBeGreaterThan(0);
    }
  });

  it("slugs should be unique", () => {
    const slugs = POSES.map((p) => p.slug);
    const uniqueSlugs = new Set(slugs);
    expect(uniqueSlugs.size).toBe(slugs.length);
  });

  it("IDs should be unique", () => {
    const ids = POSES.map((p) => p.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });
});

describe("searchPoses", () => {
  it("should find poses by name keyword", () => {
    const results = searchPoses("standing");
    expect(results.length).toBeGreaterThan(0);
  });

  it("should find poses by tag", () => {
    const results = searchPoses("casual");
    expect(results.length).toBeGreaterThan(0);
  });

  it("should return empty array for nonsense query", () => {
    const results = searchPoses("xyznonexistentterm123");
    expect(results).toEqual([]);
  });

  it("should be case insensitive", () => {
    const lower = searchPoses("fashion");
    const upper = searchPoses("FASHION");
    expect(lower.length).toBe(upper.length);
  });
});

describe("filterPoses", () => {
  it("should filter by gender male", () => {
    const results = filterPoses(POSES, { gender: "male" });
    results.forEach((p) => {
      expect(["male", "unisex"]).toContain(p.gender);
    });
  });

  it("should filter by difficulty beginner", () => {
    const results = filterPoses(POSES, { difficulty: "beginner" });
    results.forEach((p) => expect(p.difficulty).toBe("beginner"));
  });

  it("should filter by category", () => {
    const results = filterPoses(POSES, { category: "standing" });
    results.forEach((p) => expect(p.categories).toContain("standing"));
  });

  it("should return all poses when no filters", () => {
    const results = filterPoses(POSES, {});
    expect(results.length).toBe(POSES.length);
  });

  it("should combine multiple filters", () => {
    const results = filterPoses(POSES, { gender: "female", difficulty: "beginner" });
    results.forEach((p) => {
      expect(["female", "unisex"]).toContain(p.gender);
      expect(p.difficulty).toBe("beginner");
    });
  });
});

describe("getPoseBySlug", () => {
  it("should return pose for valid slug", () => {
    const pose = getPoseBySlug("confident-standing-hands-in-pockets");
    expect(pose).toBeDefined();
    expect(pose?.name).toContain("Confident Standing");
  });

  it("should return undefined for invalid slug", () => {
    const pose = getPoseBySlug("nonexistent-slug");
    expect(pose).toBeUndefined();
  });
});

describe("getFeaturedPoses", () => {
  it("should return only featured poses", () => {
    const featured = getFeaturedPoses();
    expect(featured.length).toBeGreaterThan(0);
    featured.forEach((p) => expect(p.featured).toBe(true));
  });
});

describe("getTrendingPoses", () => {
  it("should return only trending poses", () => {
    const trending = getTrendingPoses();
    expect(trending.length).toBeGreaterThan(0);
    trending.forEach((p) => expect(p.trending).toBe(true));
  });
});
