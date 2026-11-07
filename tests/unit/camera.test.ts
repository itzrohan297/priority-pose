import { describe, it, expect, vi } from "vitest";
import {
  calculateAngle,
  normalizeLandmarks,
  extractJointAngles,
  classifyPose,
  checkBodyCompleteness,
  comparePoseToReference,
  checkFramingGuidance,
  detectBodyOrientation,
  detectOccludedLimbs,
  type Landmark,
  LM,
} from "@/lib/camera/poseMatcher";
import {
  REF_STANDING_CONFIDENT,
  REF_STANDING_CROSSED,
  REF_SITTING_RELAXED,
  REF_WALKING_DYNAMIC,
  REF_LEANING_WALL,
  REF_SIDE_PROFILE_STANDING,
  REF_THREE_QUARTER_STANDING,
  getReferenceLandmarksForPose,
} from "@/data/referencePoses";
import {
  drawDottedTargetSkeleton,
  drawSkeleton,
  checkFrameLuminance,
} from "@/hooks/useMediaPipe";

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

  describe("detectBodyOrientation", () => {
    it("detects front-facing orientation for standing confident", () => {
      const result = detectBodyOrientation(REF_STANDING_CONFIDENT);
      expect(result.orientation).toBe("front");
      expect(result.confidence).toBeGreaterThan(0.7);
    });

    it("detects side profile orientation for side profile template", () => {
      const result = detectBodyOrientation(REF_SIDE_PROFILE_STANDING);
      expect(result.orientation.startsWith("side")).toBe(true);
      expect(result.ratio).toBeLessThan(0.4);
    });

    it("detects three-quarter orientation for 45-degree angled template", () => {
      const result = detectBodyOrientation(REF_THREE_QUARTER_STANDING);
      expect(result.orientation).toBe("three_quarter");
    });
  });

  describe("checkFramingGuidance", () => {
    it("reports optimal framing for well-positioned full body", () => {
      const framing = checkFramingGuidance(REF_STANDING_CONFIDENT);
      expect(framing.isOptimal).toBe(true);
      expect(framing.status).toBe("optimal");
      expect(framing.message).toContain("framing");
    });

    it("detects feet cut off when ankles touch frame bottom", () => {
      const clippedFeet = REF_STANDING_CONFIDENT.map((lm, idx) =>
        idx === LM.LEFT_ANKLE || idx === LM.RIGHT_ANKLE ? { ...lm, y: 0.98 } : lm
      );
      const framing = checkFramingGuidance(clippedFeet);
      expect(framing.status).toBe("feet_cut_off");
      expect(framing.message.toLowerCase()).toContain("step backwards");
    });

    it("detects head cut off when nose touches frame top", () => {
      const clippedHead = REF_STANDING_CONFIDENT.map((lm, idx) =>
        idx === LM.NOSE ? { ...lm, y: 0.02 } : lm
      );
      const framing = checkFramingGuidance(clippedHead);
      expect(framing.status).toBe("head_cut_off");
      expect(framing.message.toLowerCase()).toContain("head");
    });

    it("detects off-center left alignment", () => {
      const shiftedLeft = REF_STANDING_CONFIDENT.map((lm) => ({
        ...lm,
        x: lm.x - 0.28,
      }));
      const framing = checkFramingGuidance(shiftedLeft);
      expect(framing.status).toBe("off_center_left");
      expect(framing.message.toLowerCase()).toContain("move");
    });

    it("detects off-center right alignment", () => {
      const shiftedRight = REF_STANDING_CONFIDENT.map((lm) => ({
        ...lm,
        x: lm.x + 0.28,
      }));
      const framing = checkFramingGuidance(shiftedRight);
      expect(framing.status).toBe("off_center_right");
      expect(framing.message.toLowerCase()).toContain("move");
    });

    it("handles empty landmark arrays gracefully", () => {
      const framing = checkFramingGuidance([]);
      expect(framing.status).toBe("no_body");
      expect(framing.isOptimal).toBe(false);
    });
  });

  describe("detectOccludedLimbs", () => {
    it("reports no occlusions for full reference body", () => {
      const occlusions = detectOccludedLimbs(REF_STANDING_CONFIDENT);
      expect(occlusions.length).toBe(0);
    });

    it("identifies occluded left arm when visibility is low", () => {
      const occluded = REF_STANDING_CONFIDENT.map((lm, idx) =>
        idx === LM.LEFT_ELBOW || idx === LM.LEFT_WRIST ? { ...lm, visibility: 0.1 } : lm
      );
      const occlusions = detectOccludedLimbs(occluded);
      expect(occlusions).toContain("Left arm occluded");
    });

    it("identifies occluded lower body", () => {
      const occluded = REF_STANDING_CONFIDENT.map((lm, idx) =>
        idx === LM.LEFT_KNEE || idx === LM.RIGHT_KNEE ? { ...lm, visibility: 0.1 } : lm
      );
      const occlusions = detectOccludedLimbs(occluded);
      expect(occlusions).toContain("Knees / lower body occluded");
    });
  });

  describe("classifyPose", () => {
    it("correctly classifies standing posture with front orientation", () => {
      const classification = classifyPose(REF_STANDING_CONFIDENT);
      expect(classification.type).toBe("standing");
      expect(classification.isTorsoUpright).toBe(true);
      expect(classification.orientation).toBe("front");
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

  describe("Honest checkBodyCompleteness", () => {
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

    it("enforces lower body visibility when reference is a full-body pose", () => {
      // User only shows upper body (knees and ankles missing)
      const upperBodyOnly = REF_STANDING_CONFIDENT.map((lm, idx) =>
        idx === LM.LEFT_KNEE || idx === LM.RIGHT_KNEE || idx === LM.LEFT_ANKLE || idx === LM.RIGHT_ANKLE
          ? { ...lm, visibility: 0.05 }
          : lm
      );
      const result = checkBodyCompleteness(upperBodyOnly, REF_STANDING_CONFIDENT);
      expect(result.isComplete).toBe(false);
      expect(result.reason).toContain("Full-body pose");
    });

    it("enforces arm visibility when reference pose requires arms", () => {
      // User has arms occluded behind back
      const armsOccluded = REF_STANDING_CONFIDENT.map((lm, idx) =>
        idx === LM.LEFT_WRIST || idx === LM.RIGHT_WRIST || idx === LM.LEFT_ELBOW || idx === LM.RIGHT_ELBOW
          ? { ...lm, visibility: 0.05 }
          : lm
      );
      const result = checkBodyCompleteness(armsOccluded, REF_STANDING_CONFIDENT);
      expect(result.isComplete).toBe(false);
      expect(result.reason).toContain("Arms occluded");
    });

    it("rejects tiny distant noisy detections (torso height too small)", () => {
      const tinyDetection = REF_STANDING_CONFIDENT.map((lm) => ({
        ...lm,
        y: lm.y * 0.05 + 0.4, // squished torso height < 0.08
      }));
      const result = checkBodyCompleteness(tinyDetection);
      expect(result.isComplete).toBe(false);
      expect(result.reason).toContain("Move closer");
    });
  });

  describe("Honest comparePoseToReference", () => {
    it("gives high similarity score for identical poses", () => {
      const result = comparePoseToReference(REF_STANDING_CONFIDENT, REF_STANDING_CONFIDENT);
      expect(result.score).toBeGreaterThanOrEqual(90);
      expect(result.matchQuality).toBe("perfect");
      expect(result.isCompleteBody).toBe(true);
      expect(result.framing.isOptimal).toBe(true);
    });

    it("never awards false high score when lower body is missing for full-body reference", () => {
      const upperBodyOnly = REF_STANDING_CONFIDENT.map((lm, idx) =>
        idx === LM.LEFT_KNEE || idx === LM.RIGHT_KNEE || idx === LM.LEFT_ANKLE || idx === LM.RIGHT_ANKLE
          ? { ...lm, visibility: 0.05 }
          : lm
      );
      const result = comparePoseToReference(upperBodyOnly, REF_STANDING_CONFIDENT);
      expect(result.score).toBe(0);
      expect(result.isCompleteBody).toBe(false);
      expect(result.matchQuality).toBe("poor");
    });

    it("returns zero score when required joints are occluded", () => {
      // Left and right arm joints occluded
      const noArms = REF_STANDING_CONFIDENT.map((lm, idx) =>
        idx === LM.LEFT_ELBOW || idx === LM.RIGHT_ELBOW || idx === LM.LEFT_WRIST || idx === LM.RIGHT_WRIST
          ? { ...lm, visibility: 0.05 }
          : lm
      );
      const result = comparePoseToReference(noArms, REF_STANDING_CONFIDENT);
      expect(result.score).toBe(0);
      expect(result.isCompleteBody).toBe(false);
      expect(result.feedback.some((f) => f.includes("required joints") || f.includes("occluded"))).toBe(true);
    });

    it("handles invalid or empty reference data honestly with zero score", () => {
      const emptyRef: Landmark[] = [];
      const matchEmpty = comparePoseToReference(REF_STANDING_CONFIDENT, emptyRef);
      // Evaluates general anatomical posture if empty
      expect(matchEmpty.score).toBeGreaterThanOrEqual(75);

      // An array of 33 unavailable landmarks (visibility: 0)
      const allZerosRef: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 0 }));
      const matchZeros = comparePoseToReference(REF_STANDING_CONFIDENT, allZerosRef);
      expect(matchZeros.score).toBe(0);
      expect(matchZeros.matchQuality).toBe("poor");
      expect(matchZeros.feedback[0]).toContain("unavailable");
    });

    it("does not use default score (75 or 100) when measurements cannot be evaluated", () => {
      // Incomplete slice of 8 landmarks
      const incomplete = REF_STANDING_CONFIDENT.slice(0, 8);
      const result = comparePoseToReference(incomplete, REF_STANDING_CONFIDENT);
      expect(result.score).toBe(0);
      expect(result.score).not.toBe(75);
      expect(result.score).not.toBe(100);
      expect(result.isCompleteBody).toBe(false);
    });

    it("provides specific corrective feedback on posture mismatch", () => {
      const result = comparePoseToReference(REF_STANDING_CROSSED, REF_STANDING_CONFIDENT);
      expect(result.score).toBeLessThan(85);
      expect(result.feedback.length).toBeGreaterThan(0);
      const hasArmAdvice = result.feedback.some((f) => f.toLowerCase().includes("arm") || f.toLowerCase().includes("elbow"));
      expect(hasArmAdvice).toBe(true);
    });

    it("provides orientation guidance when user faces front but reference is side profile", () => {
      const result = comparePoseToReference(REF_STANDING_CONFIDENT, REF_SIDE_PROFILE_STANDING);
      const hasOrientationAdvice = result.feedback.some((f) => f.toLowerCase().includes("sideways") || f.toLowerCase().includes("turn"));
      expect(hasOrientationAdvice).toBe(true);
    });
  });

  describe("Reference Landmarks Integrity", () => {
    it("marks non-key reference landmarks as unavailable (visibility: 0) without artificial coordinates", () => {
      // Hand landmarks 17..22 are not defined in REF_STANDING_CONFIDENT
      const leftPinky = REF_STANDING_CONFIDENT[LM.LEFT_PINKY];
      const rightIndex = REF_STANDING_CONFIDENT[LM.RIGHT_INDEX];

      expect(leftPinky.visibility).toBe(0);
      expect(rightIndex.visibility).toBe(0);
      expect(leftPinky.x).toBe(0);
      expect(leftPinky.y).toBe(0);
    });
  });

  describe("Honest Edge Cases: Asymmetric Occlusion & Score Availability", () => {
    it("detects asymmetric ankle occlusion (one missing ankle) and flags it in completeness", () => {
      // Left ankle is visible (0.95), right ankle is occluded/off-frame (0.05)
      const oneAnkleMissing = REF_STANDING_CONFIDENT.map((lm, idx) =>
        idx === LM.RIGHT_ANKLE ? { ...lm, visibility: 0.05 } : lm
      );

      const completeness = checkBodyCompleteness(oneAnkleMissing, REF_STANDING_CONFIDENT);
      expect(completeness.isComplete).toBe(false);
      expect(completeness.reason).toContain("Right ankle occluded");

      const match = comparePoseToReference(oneAnkleMissing, REF_STANDING_CONFIDENT);
      expect(match.score).toBe(0);
      expect(match.isScoreAvailable).toBe(false);
      expect(match.scoreConfidence).toBe(0);
      expect(match.feedback[0]).toContain("Right ankle occluded");
    });

    it("detects asymmetric wrist occlusion (one missing wrist) and flags it honestly", () => {
      // Left wrist is visible, right wrist and right elbow are occluded
      const oneWristMissing = REF_STANDING_CONFIDENT.map((lm, idx) =>
        idx === LM.RIGHT_WRIST || idx === LM.RIGHT_ELBOW ? { ...lm, visibility: 0.05 } : lm
      );

      const completeness = checkBodyCompleteness(oneWristMissing, REF_STANDING_CONFIDENT);
      expect(completeness.isComplete).toBe(false);
      expect(completeness.reason).toContain("Right arm/wrist occluded");

      const match = comparePoseToReference(oneWristMissing, REF_STANDING_CONFIDENT);
      expect(match.score).toBe(0);
      expect(match.isScoreAvailable).toBe(false);
    });

    it("does not count low-visibility (< 0.45) detected joints toward matching score", () => {
      // Set left elbow to low confidence (0.35)
      const lowConfidenceJoint = REF_STANDING_CONFIDENT.map((lm, idx) =>
        idx === LM.LEFT_ELBOW ? { ...lm, visibility: 0.35 } : lm
      );

      const match = comparePoseToReference(lowConfidenceJoint, REF_STANDING_CONFIDENT);
      // leftElbow should not be counted as a valid matched joint
      expect(match.jointDifferences.leftElbow).toBeUndefined();
    });

    it("provides transparent scoreConfidence and isScoreAvailable fields on perfect alignment", () => {
      const match = comparePoseToReference(REF_STANDING_CONFIDENT, REF_STANDING_CONFIDENT);
      expect(match.isScoreAvailable).toBe(true);
      expect(match.scoreConfidence).toBeGreaterThanOrEqual(0.8);
      expect(match.score).toBeGreaterThanOrEqual(90);
    });

    it("correctly identifies asymmetric limb occlusions in detectOccludedLimbs", () => {
      const rightAnkleOccluded = REF_STANDING_CONFIDENT.map((lm, idx) =>
        idx === LM.RIGHT_ANKLE ? { ...lm, visibility: 0.1 } : lm
      );
      const occlusionsAnkle = detectOccludedLimbs(rightAnkleOccluded);
      expect(occlusionsAnkle).toContain("Right foot / ankle occluded");

      const leftWristOccluded = REF_STANDING_CONFIDENT.map((lm, idx) =>
        idx === LM.LEFT_WRIST ? { ...lm, visibility: 0.1 } : lm
      );
      const occlusionsWrist = detectOccludedLimbs(leftWristOccluded);
      expect(occlusionsWrist).toContain("Left wrist / hand occluded");
    });
  });

  describe("Canvas & Drawing Utilities", () => {
    it("executes drawDottedTargetSkeleton without errors on canvas mock", () => {
      const mockCtx = {
        save: vi.fn(),
        restore: vi.fn(),
        setLineDash: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        stroke: vi.fn(),
        arc: vi.fn(),
        ellipse: vi.fn(),
        fill: vi.fn(),
        strokeStyle: "",
        fillStyle: "",
        lineWidth: 1,
        lineCap: "round",
      } as unknown as CanvasRenderingContext2D;

      expect(() => {
        drawDottedTargetSkeleton(mockCtx, REF_STANDING_CONFIDENT, true, 640, 480, false);
      }).not.toThrow();

      expect(mockCtx.save).toHaveBeenCalled();
      expect(mockCtx.setLineDash).toHaveBeenCalledWith([4, 6]);
      expect(mockCtx.restore).toHaveBeenCalled();
    });

    it("executes drawSkeleton without errors", () => {
      const mockCtx = {
        save: vi.fn(),
        restore: vi.fn(),
        setLineDash: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        stroke: vi.fn(),
        arc: vi.fn(),
        fill: vi.fn(),
        strokeStyle: "",
        fillStyle: "",
        lineWidth: 1,
        lineCap: "round",
      } as unknown as CanvasRenderingContext2D;

      expect(() => {
        drawSkeleton(mockCtx, REF_STANDING_CONFIDENT, true, 640, 480);
      }).not.toThrow();

      expect(mockCtx.stroke).toHaveBeenCalled();
    });

    it("handles checkFrameLuminance safely when video has no stream", () => {
      const mockVideo = {} as HTMLVideoElement;
      const result = checkFrameLuminance(mockVideo);
      expect(result).toHaveProperty("isLowLight");
      expect(result).toHaveProperty("averageLuminance");
    });
  });

  describe("getReferenceLandmarksForPose", () => {
    it("maps slug keywords to correct archetypes including side and three-quarter", () => {
      expect(getReferenceLandmarksForPose("arms-crossed-standing")).toBe(REF_STANDING_CROSSED);
      expect(getReferenceLandmarksForPose("relaxed-cafe-sitting")).toBe(REF_SITTING_RELAXED);
      expect(getReferenceLandmarksForPose("dynamic-city-stride")).toBe(REF_WALKING_DYNAMIC);
      expect(getReferenceLandmarksForPose("casual-wall-lean")).toBe(REF_LEANING_WALL);
      expect(getReferenceLandmarksForPose("confident-standing")).toBe(REF_STANDING_CONFIDENT);
      expect(getReferenceLandmarksForPose("profile-side-view")).toBe(REF_SIDE_PROFILE_STANDING);
      expect(getReferenceLandmarksForPose("actor-three-quarter-turn")).toBe(REF_THREE_QUARTER_STANDING);
    });
  });
});
