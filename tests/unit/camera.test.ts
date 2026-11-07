import { describe, it, expect } from "vitest";
import {
  calculateAngle,
  normalizeLandmarks,
  extractJointAngles,
  classifyPose,
  checkBodyCompleteness,
  comparePoseToReference,
  type Landmark,
  LM,
} from "@/lib/camera/poseMatcher";
import {
  REF_STANDING_CONFIDENT,
  REF_STANDING_CROSSED,
  REF_SITTING_RELAXED,
  REF_WALKING_DYNAMIC,
  REF_LEANING_WALL,
  getReferenceLandmarksForPose,
} from "@/data/referencePoses";

describe("Camera Studio & Pose Matcher", () => {
  describe("calculateAngle", () => {
    it("calculates exact 90-degree right angle", () => {
      const a: Landmark = { x: 0, y: 1 };
      const b: Landmark = { x: 0, y: 0 }; // vertex
      const c: Landmark = { x: 1, y: 0 };
      const angle = calculateAngle(a, b, c);
      expect(angle).toBe(90);
    });

    it("calculates 180-degree straight arm angle", () => {
      const a: Landmark = { x: 0, y: 0 };
      const b: Landmark = { x: 1, y: 0 }; // vertex
      const c: Landmark = { x: 2, y: 0 };
      const angle = calculateAngle(a, b, c);
      expect(angle).toBe(180);
    });

    it("handles zero magnitude safely", () => {
      const a: Landmark = { x: 0, y: 0 };
      const b: Landmark = { x: 0, y: 0 };
      const c: Landmark = { x: 0, y: 0 };
      expect(calculateAngle(a, b, c)).toBe(0);
    });
  });

  describe("normalizeLandmarks", () => {
    it("handles empty arrays safely", () => {
      expect(normalizeLandmarks([])).toEqual([]);
    });

    it("makes landmarks scale- and position-invariant", () => {
      const scaledLms = REF_STANDING_CONFIDENT.map((lm) => ({
        ...lm,
        x: lm.x * 2 + 10,
        y: lm.y * 2 + 5,
      }));

      const norm1 = normalizeLandmarks(REF_STANDING_CONFIDENT);
      const norm2 = normalizeLandmarks(scaledLms);

      // Relative coordinates should be equivalent
      expect(norm1[LM.LEFT_SHOULDER].x).toBeCloseTo(norm2[LM.LEFT_SHOULDER].x, 2);
      expect(norm1[LM.LEFT_SHOULDER].y).toBeCloseTo(norm2[LM.LEFT_SHOULDER].y, 2);
    });
  });

  describe("extractJointAngles", () => {
    it("extracts valid elbow and shoulder angles from reference standing", () => {
      const angles = extractJointAngles(REF_STANDING_CONFIDENT);
      expect(angles.leftElbow).toBeGreaterThan(120);
      expect(angles.rightElbow).toBeGreaterThan(120);
      expect(angles.spineAngle).toBeLessThan(10); // upright spine
    });

    it("detects crossed arm angle in standing crossed reference", () => {
      const angles = extractJointAngles(REF_STANDING_CROSSED);
      expect(angles.leftElbow).toBeLessThan(95); // bent crossed arm
      expect(angles.rightElbow).toBeLessThan(95);
    });
  });

  describe("classifyPose", () => {
    it("correctly classifies standing posture", () => {
      const classification = classifyPose(REF_STANDING_CONFIDENT);
      expect(classification.type).toBe("standing");
      expect(classification.isTorsoUpright).toBe(true);
    });

    it("correctly classifies sitting posture", () => {
      const classification = classifyPose(REF_SITTING_RELAXED);
      expect(classification.type).toBe("sitting");
      expect(classification.hipKneeAlignment).toBe("flexed");
    });

    it("correctly classifies leaning posture", () => {
      const classification = classifyPose(REF_LEANING_WALL);
      expect(classification.type).toBe("leaning");
    });

    it("correctly classifies dynamic / walking posture", () => {
      const classification = classifyPose(REF_WALKING_DYNAMIC);
      expect(classification.type).toBe("walking");
      expect(classification.hipKneeAlignment).toBe("asymmetric");
    });

    it("returns unknown when landmarks are insufficient", () => {
      const classification = classifyPose([]);
      expect(classification.type).toBe("unknown");
      expect(classification.confidence).toBe(0);
    });
  });

  describe("checkBodyCompleteness", () => {
    it("passes for full reference landmarks", () => {
      const result = checkBodyCompleteness(REF_STANDING_CONFIDENT);
      expect(result.isComplete).toBe(true);
    });

    it("flags missing face/shoulders", () => {
      const incomplete = REF_STANDING_CONFIDENT.map((lm, idx) =>
        idx === LM.NOSE ? { ...lm, visibility: 0.1 } : lm
      );
      const result = checkBodyCompleteness(incomplete);
      expect(result.isComplete).toBe(false);
      expect(result.reason).toContain("Face/head");
    });

    it("avoids misleading scores when body detection is incomplete", () => {
      const incomplete = REF_STANDING_CONFIDENT.slice(0, 10);
      const match = comparePoseToReference(incomplete, REF_STANDING_CONFIDENT);
      expect(match.score).toBe(0);
      expect(match.isCompleteBody).toBe(false);
    });
  });

  describe("comparePoseToReference", () => {
    it("gives high similarity score for identical poses", () => {
      const result = comparePoseToReference(REF_STANDING_CONFIDENT, REF_STANDING_CONFIDENT);
      expect(result.score).toBeGreaterThanOrEqual(90);
      expect(result.matchQuality).toBe("perfect");
      expect(result.isCompleteBody).toBe(true);
    });

    it("provides specific corrective feedback on posture mismatch", () => {
      // Detected pose has crossed arms, but reference is standing confident
      const result = comparePoseToReference(REF_STANDING_CROSSED, REF_STANDING_CONFIDENT);
      expect(result.score).toBeLessThan(85);
      expect(result.feedback.length).toBeGreaterThan(0);
      // Feedback should suggest extending arms
      const hasArmAdvice = result.feedback.some((f) => f.toLowerCase().includes("arm") || f.toLowerCase().includes("elbow"));
      expect(hasArmAdvice).toBe(true);
    });

    it("evaluates anatomical posture when no reference is provided", () => {
      const result = comparePoseToReference(REF_STANDING_CONFIDENT);
      expect(result.score).toBeGreaterThanOrEqual(75);
      expect(result.isCompleteBody).toBe(true);
    });
  });

  describe("getReferenceLandmarksForPose", () => {
    it("maps slug keywords to correct archetype", () => {
      expect(getReferenceLandmarksForPose("arms-crossed-standing")).toBe(REF_STANDING_CROSSED);
      expect(getReferenceLandmarksForPose("relaxed-cafe-sitting")).toBe(REF_SITTING_RELAXED);
      expect(getReferenceLandmarksForPose("dynamic-city-stride")).toBe(REF_WALKING_DYNAMIC);
      expect(getReferenceLandmarksForPose("casual-wall-lean")).toBe(REF_LEANING_WALL);
      expect(getReferenceLandmarksForPose("confident-standing")).toBe(REF_STANDING_CONFIDENT);
    });
  });
});
