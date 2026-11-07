import { describe, it, expect } from "vitest";
import { POSES, POSE_CATEGORIES } from "@/data/poses";

describe("Pose Catalogue & Photography Integrity", () => {
  it("contains exactly 30 catalogue poses", () => {
    expect(POSES.length).toBe(30);
  });

  it("every pose has a valid high-resolution human editorial imageUrl", () => {
    for (const pose of POSES) {
      expect(pose.imageUrl).toBeDefined();
      expect(typeof pose.imageUrl).toBe("string");
      expect(pose.imageUrl!.startsWith("https://images.unsplash.com/")).toBe(true);
      expect(pose.imageUrl!.length).toBeGreaterThan(30);
    }
  });

  it("every pose has a valid SVG fallback illustration", () => {
    for (const pose of POSES) {
      expect(pose.svgIllustration).toBeDefined();
      expect(pose.svgIllustration!.includes("<svg")).toBe(true);
      expect(pose.svgIllustration!.includes("</svg>")).toBe(true);
    }
  });

  it("camera distance and framing attributes are valid across all poses", () => {
    const validDistances = ["close-up", "medium", "full-body", "environmental"];
    const validAngles = ["front", "side", "three-quarter", "overhead", "low-angle"];

    for (const pose of POSES) {
      expect(validDistances).toContain(pose.cameraDistance);
      expect(validAngles).toContain(pose.cameraAngle);
    }
  });

  it("key poses have photography suitable for their intended framing", () => {
    const confidentStanding = POSES.find((p) => p.slug === "confident-standing-hands-in-pockets");
    expect(confidentStanding).toBeDefined();
    expect(confidentStanding!.cameraDistance).toBe("full-body");
    expect(confidentStanding!.imageUrl).toContain("photo-1552374196-1ab2a1c593e8");

    const armsCrossed = POSES.find((p) => p.slug === "arms-crossed-standing");
    expect(armsCrossed).toBeDefined();
    expect(armsCrossed!.imageUrl).toContain("photo-1573496359142-b8d87734a5a2");

    const overShoulder = POSES.find((p) => p.slug === "over-shoulder-glance");
    expect(overShoulder).toBeDefined();
    expect(overShoulder!.imageUrl).toContain("photo-1496747611176-843222e1e57c");

    const beachWaves = POSES.find((p) => p.slug === "beach-walking-waves");
    expect(beachWaves).toBeDefined();
    expect(beachWaves!.imageUrl).toContain("photo-1500917293891-ef795e70e1f6");

    const silhouette = POSES.find((p) => p.slug === "golden-hour-silhouette");
    expect(silhouette).toBeDefined();
    expect(silhouette!.imageUrl).toContain("photo-1508873535684-277a3cbcc4e8");
  });
});
