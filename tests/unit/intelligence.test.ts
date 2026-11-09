import { describe, it, expect } from "vitest";
import {
  createCanonicalBenchmarkDataset,
  splitDataset,
} from "@/lib/intelligence/dataset";
import {
  calculatePCK,
  calculateMeanAngularError,
  evaluateClassifier,
} from "@/lib/intelligence/evaluation";
import {
  classifyPose,
  mirrorLandmarks,
  comparePoseToReference,
  LM,
  type Landmark,
} from "@/lib/camera/poseMatcher";
import {
  POSE_REFERENCE_DATASET,
  getReferenceRecordForPose,
  getAllReferenceRecords,
  REFERENCE_DATASET_VERSION,
  build33Landmarks,
} from "@/lib/intelligence/referenceDataset";
import { validateReferenceDataset } from "@/lib/intelligence/validation";
import {
  validateImageProvenance,
  validateExtractedLandmarks,
  extractPoseReferenceFromLandmarks,
  reviewAndCorrectPoseReference,
} from "@/lib/intelligence/extraction";
import { searchSimilarReferencePoses } from "@/lib/intelligence/referenceSearch";
import { POSES } from "@/data/poses";

describe("Pose Intelligence & Reference Dataset (Phase 7)", () => {
  // ── 1. Canonical Benchmark & Dataset Utilities ────────────────────────────
  describe("createCanonicalBenchmarkDataset", () => {
    it("generates a valid benchmark dataset with metadata and distribution", () => {
      const dataset = createCanonicalBenchmarkDataset();
      expect(dataset.version).toBe("1.0.0");
      expect(dataset.totalSamples).toBeGreaterThanOrEqual(6);
      expect(dataset.classDistribution.standing).toBeGreaterThan(0);
      expect(dataset.classDistribution.sitting).toBeGreaterThan(0);
      expect(dataset.classDistribution.leaning).toBeGreaterThan(0);
      expect(dataset.classDistribution.walking).toBeGreaterThan(0);

      for (const sample of dataset.samples) {
        expect(sample.landmarks.length).toBe(33);
        expect(sample.normalizedLandmarks.length).toBe(33);
        expect(sample.license).toBe("synthetic-canonical");
      }
    });

    it("splits samples into train and validation subsets", () => {
      const dataset = createCanonicalBenchmarkDataset();
      const { train, val } = splitDataset(dataset, 0.67);

      expect(train.split).toBe("train");
      expect(val.split).toBe("val");
      expect(train.totalSamples + val.totalSamples).toBe(dataset.totalSamples);
      expect(train.totalSamples).toBeGreaterThan(0);
      expect(val.totalSamples).toBeGreaterThan(0);
    });
  });

  // ── 2. Evaluation Metrics ──────────────────────────────────────────────────
  describe("Evaluation Metrics (PCK, MAE & Classifier Evaluation)", () => {
    it("yields 100% PCK for identical landmark sets", () => {
      const dataset = createCanonicalBenchmarkDataset();
      const sample = dataset.samples[0];
      const pck = calculatePCK(sample.landmarks, sample.landmarks, 0.2);
      expect(pck).toBe(100);
    });

    it("reduces PCK when keypoints are offset beyond threshold", () => {
      const dataset = createCanonicalBenchmarkDataset();
      const sample = dataset.samples[0];
      const shifted = sample.landmarks.map((lm) => ({ ...lm, x: lm.x + 0.35 }));
      const pck = calculatePCK(shifted, sample.landmarks, 0.2);
      expect(pck).toBeLessThan(50);
    });

    it("calculates exact mean angular error across joints", () => {
      const anglesA = { elbow: 90, knee: 180, shoulder: 45 };
      const anglesB = { elbow: 100, knee: 170, shoulder: 45 }; // diffs: 10, 10, 0 -> avg 6.7
      const mae = calculateMeanAngularError(anglesA, anglesB);
      expect(mae).toBe(6.7);
    });

    it("handles null or missing joints gracefully in MAE", () => {
      const anglesA = { elbow: 90, knee: null };
      const anglesB = { elbow: 100, knee: 180 };
      const mae = calculateMeanAngularError(anglesA, anglesB);
      expect(mae).toBe(10);
    });

    it("evaluates classifyPose across the canonical benchmark", () => {
      const dataset = createCanonicalBenchmarkDataset();
      const metrics = evaluateClassifier(dataset.samples, classifyPose);

      expect(metrics.totalEvaluated).toBe(dataset.samples.length);
      expect(metrics.accuracy).toBeGreaterThanOrEqual(0.8);
      expect(metrics.perClassMetrics.standing?.precision).toBeGreaterThan(0);
      expect(metrics.perClassMetrics.sitting?.f1Score).toBeGreaterThan(0);
    });
  });

  // ── 3. Reference Dataset Architecture (30 Poses) ───────────────────────────
  describe("30-Pose Reference Dataset Architecture", () => {
    it("contains complete reference records for all 30 catalogue poses", () => {
      expect(POSE_REFERENCE_DATASET).toHaveLength(30);
      expect(getAllReferenceRecords()).toHaveLength(30);

      // Verify every pose in POSES has a matching reference record
      for (const pose of POSES) {
        const record = getReferenceRecordForPose(pose.slug);
        expect(record).toBeDefined();
        expect(record?.poseId).toBe(pose.id);
        expect(record?.name).toBe(pose.name);
        expect(record?.version).toBe(REFERENCE_DATASET_VERSION);
      }
    });

    it("ensures each record has 33 landmark slots, normalized vectors, and valid required joints", () => {
      for (const record of POSE_REFERENCE_DATASET) {
        expect(record.landmarks).toHaveLength(33);
        expect(record.normalizedLandmarks).toHaveLength(33);
        expect(record.requiredLandmarks.length).toBeGreaterThan(0);
        expect(record.requiredJoints.length).toBeGreaterThan(0);

        // Every required landmark must have positive visibility
        for (const reqIdx of record.requiredLandmarks) {
          expect(record.landmarks[reqIdx].visibility).toBeGreaterThan(0);
        }

        // Must be explicitly labeled with provenance
        expect(record.provenance).toBe("synthetic-canonical");
        expect(record.metadata.authorReviewStatus).toBe("synthetic-canonical");
        expect(record.metadata.imageProvenance?.verificationStatus).toBe("synthetic");
      }
    });

    it("resolves records by poseId or slug interchangeably", () => {
      const bySlug = getReferenceRecordForPose("confident-standing-hands-in-pockets");
      const byId = getReferenceRecordForPose("pose-001");

      expect(bySlug).toBeDefined();
      expect(byId).toBeDefined();
      expect(bySlug?.poseId).toBe(byId?.poseId);
    });
  });

  // ── 4. Automated Dataset Validation ────────────────────────────────────────
  describe("Dataset Validation Suite (validateReferenceDataset)", () => {
    it("passes validation cleanly with 0 errors across the complete 30-pose dataset", () => {
      const report = validateReferenceDataset(POSE_REFERENCE_DATASET);
      expect(report.isValid).toBe(true);
      expect(report.errors).toHaveLength(0);
      expect(report.stats.total).toBe(30);
      expect(report.stats.syntheticCanonical).toBe(30);
      expect(report.stats.averageQualityScore).toBeGreaterThanOrEqual(0.9);
      expect(report.stats.categories.standing).toBeGreaterThan(0);
      expect(report.stats.categories.sitting).toBeGreaterThan(0);
    });

    it("detects duplicate pose IDs or duplicate slugs", () => {
      const corrupted = [
        ...POSE_REFERENCE_DATASET,
        { ...POSE_REFERENCE_DATASET[0] }, // Exact duplicate
      ];
      const report = validateReferenceDataset(corrupted);
      expect(report.isValid).toBe(false);
      expect(report.errors.some((e) => e.includes("Duplicate poseId"))).toBe(true);
      expect(report.errors.some((e) => e.includes("Duplicate slug"))).toBe(true);
    });

    it("detects invalid non-numeric or NaN landmark coordinates", () => {
      const corruptedRecord = {
        ...POSE_REFERENCE_DATASET[0],
        landmarks: POSE_REFERENCE_DATASET[0].landmarks.map((lm, idx) =>
          idx === 0 ? { ...lm, x: NaN } : lm
        ),
      };
      const report = validateReferenceDataset([corruptedRecord]);
      expect(report.isValid).toBe(false);
      expect(report.errors.some((e) => e.includes("not a finite number"))).toBe(true);
    });

    it("detects empty requiredLandmarks or invalid visibility values", () => {
      const corruptedRecord = {
        ...POSE_REFERENCE_DATASET[0],
        requiredLandmarks: [],
        landmarks: POSE_REFERENCE_DATASET[0].landmarks.map((lm, idx) =>
          idx === 1 ? { ...lm, visibility: 1.5 } : lm
        ),
      };
      const report = validateReferenceDataset([corruptedRecord]);
      expect(report.isValid).toBe(false);
      expect(report.errors.some((e) => e.includes("requiredLandmarks array cannot be empty"))).toBe(true);
      expect(report.errors.some((e) => e.includes("outside [0, 1]"))).toBe(true);
    });
  });

  // ── 5. Controlled Landmark Extraction & Licensing ──────────────────────────
  describe("Controlled Reference Landmark Extraction & Review", () => {
    const validSamplePoints = {
      0: { x: 0.50, y: 0.16 }, // nose
      11: { x: 0.40, y: 0.28 }, // left shoulder
      12: { x: 0.60, y: 0.28 }, // right shoulder
      13: { x: 0.36, y: 0.42 }, // left elbow
      14: { x: 0.64, y: 0.42 }, // right elbow
      15: { x: 0.42, y: 0.53 }, // left wrist
      16: { x: 0.58, y: 0.53 }, // right wrist
      23: { x: 0.44, y: 0.52 }, // left hip
      24: { x: 0.56, y: 0.52 }, // right hip
      25: { x: 0.43, y: 0.72 }, // left knee
      26: { x: 0.57, y: 0.72 }, // right knee
      27: { x: 0.42, y: 0.90 }, // left ankle
      28: { x: 0.58, y: 0.90 }, // right ankle
    };

    it("strictly prohibits scraping social media platforms", () => {
      const socialUrls = [
        "https://instagram.com/p/C12345678",
        "https://www.tiktok.com/@creator/video/123",
        "https://pinterest.com/pin/987654",
        "https://twitter.com/user/status/123",
        "https://x.com/user/status/456",
      ];

      for (const url of socialUrls) {
        const check = validateImageProvenance({
          imageUri: url,
          license: "open-source-cc0",
          verificationStatus: "verified",
          consentConfirmed: true,
        });
        expect(check.allowed).toBe(false);
        expect(check.reason).toContain("Social media scraping is strictly prohibited");
      }
    });

    it("rejects unverified licenses and unconfirmed user consent", () => {
      const unauthCheck = validateImageProvenance({
        license: "unauthorized-web-download",
        verificationStatus: "unverified",
        consentConfirmed: false,
      });
      expect(unauthCheck.allowed).toBe(false);

      const noConsentCheck = validateImageProvenance({
        license: "consented-user",
        verificationStatus: "unverified",
        consentConfirmed: false,
      });
      expect(noConsentCheck.allowed).toBe(false);
      expect(noConsentCheck.reason).toContain("User consent must be explicitly confirmed");
    });

    it("validates anatomical hierarchy (rejects inverted head or shoulders below hips)", () => {
      const invertedLandmarks: Landmark[] = build33Landmarks({
        0: { x: 0.50, y: 0.80 }, // Head below hips!
        11: { x: 0.40, y: 0.60 },
        12: { x: 0.60, y: 0.60 },
        23: { x: 0.44, y: 0.30 }, // Hips above shoulders!
        24: { x: 0.56, y: 0.30 },
      });

      const validation = validateExtractedLandmarks(invertedLandmarks, "full-body");
      expect(validation.isValid).toBe(false);
      expect(validation.issues.some((i) => i.includes("Head/nose is positioned below shoulder level"))).toBe(true);
      expect(validation.issues.some((i) => i.includes("inverted body"))).toBe(true);
    });

    it("successfully creates draft reference record from authorized landmarks", () => {
      const fullPoints: Record<number, { x: number; y: number; visibility: number }> = {};
      for (let i = 0; i < 33; i++) {
        fullPoints[i] = { x: 0.5, y: 0.5, visibility: 0.92 };
      }
      Object.assign(fullPoints, validSamplePoints);
      const rawLandmarks = build33Landmarks(fullPoints);
      const res = extractPoseReferenceFromLandmarks({
        poseId: "extracted-001",
        slug: "authorized-studio-standing",
        name: "Authorized Studio Standing",
        category: "standing",
        framing: "full-body",
        cameraAngle: "front",
        rawLandmarks,
        imageProvenance: {
          license: "proprietary-authorized",
          verificationStatus: "verified",
          consentConfirmed: true,
        },
      });

      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.record.provenance).toBe("extracted-image");
        expect(res.record.metadata.authorReviewStatus).toBe("draft");
        expect(res.record.metadata.qualityScore).toBeGreaterThanOrEqual(0.8);
      }
    });

    it("applies manual review, adjusts coordinates, and promotes to reviewed-ground-truth", () => {
      const fullPoints: Record<number, { x: number; y: number; visibility: number }> = {};
      for (let i = 0; i < 33; i++) {
        fullPoints[i] = { x: 0.5, y: 0.5, visibility: 0.92 };
      }
      Object.assign(fullPoints, validSamplePoints);
      const rawLandmarks = build33Landmarks(fullPoints);
      const res = extractPoseReferenceFromLandmarks({
        poseId: "extracted-002",
        slug: "studio-portrait-pose",
        name: "Studio Portrait Pose",
        category: "standing",
        framing: "full-body",
        cameraAngle: "front",
        rawLandmarks,
        imageProvenance: {
          license: "open-source-cc0",
          verificationStatus: "verified",
          consentConfirmed: true,
        },
      });

      expect(res.success).toBe(true);
      if (!res.success) return;

      const reviewed = reviewAndCorrectPoseReference(res.record, {
        reviewerNotes: "Adjusted left wrist position to rest at pocket seam and approved.",
        status: "approved",
        landmarkAdjustments: {
          [LM.LEFT_WRIST]: { x: 0.43, y: 0.54 },
        },
        overrideOrientation: "front",
      });

      expect(reviewed.provenance).toBe("reviewed-ground-truth");
      expect(reviewed.metadata.authorReviewStatus).toBe("approved");
      expect(reviewed.landmarks[LM.LEFT_WRIST].x).toBe(0.43);
      expect(reviewed.metadata.sourceNote).toContain("Adjusted left wrist position");
    });
  });

  // ── 6. Landmark Mirroring & Camera Geometry ────────────────────────────────
  describe("Camera Mirroring (mirrorLandmarks)", () => {
    it("mirrors x coordinates (1 - x) and accurately swaps left/right anatomical pairs", () => {
      const testLandmarks: Landmark[] = [
        { x: 0.45, y: 0.20 }, // 0: nose
        ...Array(10).fill({ x: 0.5, y: 0.5 }), // 1..10
        { x: 0.35, y: 0.30 }, // 11: left shoulder
        { x: 0.65, y: 0.30 }, // 12: right shoulder
        { x: 0.30, y: 0.45 }, // 13: left elbow
        { x: 0.70, y: 0.45 }, // 14: right elbow
        ...Array(18).fill({ x: 0.5, y: 0.5 }),
      ];

      const mirrored = mirrorLandmarks(testLandmarks);

      // Nose: x becomes 1 - 0.45 = 0.55, index stays 0
      expect(mirrored[0].x).toBeCloseTo(0.55);

      // Left shoulder (11): receives right shoulder's x (0.65) mirrored: 1 - 0.65 = 0.35
      expect(mirrored[11].x).toBeCloseTo(0.35);

      // Right shoulder (12): receives left shoulder's x (0.35) mirrored: 1 - 0.35 = 0.65
      expect(mirrored[12].x).toBeCloseTo(0.65);
    });

    it("double mirroring preserves original landmarks (involution property)", () => {
      const sample = POSE_REFERENCE_DATASET[0].landmarks;
      const doubleMirrored = mirrorLandmarks(mirrorLandmarks(sample));

      for (let i = 0; i < 33; i++) {
        expect(doubleMirrored[i].x).toBeCloseTo(sample[i].x, 5);
        expect(doubleMirrored[i].y).toBeCloseTo(sample[i].y, 5);
      }
    });
  });

  // ── 7. Pose Classification Enhancements ───────────────────────────────────
  describe("Pose Classification (Standing, Sitting, Leaning, Walking, Supported)", () => {
    it("distinguishes unknown from confirmed poses via isInsufficientData flag", () => {
      const emptyLms: Landmark[] = [];
      const res = classifyPose(emptyLms);
      expect(res.type).toBe("unknown");
      expect(res.isInsufficientData).toBe(true);

      const partialLms: Landmark[] = Array(15).fill({ x: 0.5, y: 0.5, visibility: 0.9 });
      const partialRes = classifyPose(partialLms);
      expect(partialRes.type).toBe("unknown");
      expect(partialRes.isInsufficientData).toBe(true);
    });

    it("classifies standing poses with upright spine and extended limbs", () => {
      const standing = POSE_REFERENCE_DATASET[0].landmarks;
      const res = classifyPose(standing);
      expect(res.type).toBe("standing");
      expect(res.isTorsoUpright).toBe(true);
      expect(res.isInsufficientData).toBe(false);
      expect(res.confidence).toBeGreaterThanOrEqual(0.8);
    });

    it("classifies sitting poses when hips and knees are flexed", () => {
      const sitting = POSE_REFERENCE_DATASET[3].landmarks; // Sitting steps
      const res = classifyPose(sitting);
      expect(res.type).toBe("sitting");
      expect(res.hipKneeAlignment).toBe("flexed");
      expect(res.isInsufficientData).toBe(false);
    });

    it("classifies leaning poses when spine tilts >= 14°", () => {
      const leaning = POSE_REFERENCE_DATASET[18].landmarks; // Street wall lean
      const res = classifyPose(leaning);
      expect(res.type).toBe("leaning");
      expect(res.isInsufficientData).toBe(false);
    });

    it("classifies supported meditative postures (wide lotus knees)", () => {
      const yoga = POSE_REFERENCE_DATASET[29].landmarks; // Yoga nature meditation
      const res = classifyPose(yoga);
      expect(res.type).toBe("supported");
      expect(res.isInsufficientData).toBe(false);
      expect(res.reason).toContain("ground-supported");
    });
  });

  // ── 8. Reference Search & Similarity Ranking ──────────────────────────────
  describe("Reference Search Engine (searchSimilarReferencePoses)", () => {
    it("returns empty result with isConfident=false when input has insufficient data", () => {
      const res = searchSimilarReferencePoses([]);
      expect(res.matches).toHaveLength(0);
      expect(res.isConfident).toBe(false);
      expect(res.totalEvaluated).toBe(0);
    });

    it("accurately ranks standing poses high when given standing landmarks", () => {
      const standingQuery = POSE_REFERENCE_DATASET[0].landmarks;
      const res = searchSimilarReferencePoses(standingQuery, 5);

      expect(res.matches.length).toBeGreaterThan(0);
      expect(res.isConfident).toBe(true);
      expect(res.totalEvaluated).toBe(30);

      // Top match should be the identical or highly similar standing pose
      expect(res.matches[0].poseId).toBe("pose-001");
      expect(res.matches[0].similarityScore).toBeGreaterThanOrEqual(90);
      expect(res.evaluationDisclaimer).toContain("Geometric heuristic ranking");
    });

    it("ranks sitting poses high when given seated landmarks", () => {
      const sittingQuery = POSE_REFERENCE_DATASET[3].landmarks;
      const res = searchSimilarReferencePoses(sittingQuery, 5);

      expect(res.matches.length).toBeGreaterThan(0);
      expect(res.matches[0].category).toBe("sitting");
    });
  });

  // ── 9. Pose-Specific Required Landmark Matching & Honest Scoring ───────────
  describe("Pose-Specific Required Landmark Matching", () => {
    it("returns 0 score and isScoreAvailable=false when required landmark is occluded", () => {
      const fullStanding = POSE_REFERENCE_DATASET[0].landmarks;
      const refRecord = POSE_REFERENCE_DATASET[0];

      // Occlude right ankle (index 28), which is required for full-body pose-001
      const occludedAnkle = fullStanding.map((lm, idx) =>
        idx === LM.RIGHT_ANKLE ? { ...lm, visibility: 0.1 } : lm
      );

      const result = comparePoseToReference(occludedAnkle, refRecord.landmarks, {
        requiredLandmarks: refRecord.requiredLandmarks,
        requiredJoints: refRecord.requiredJoints,
        poseName: refRecord.name,
      });

      expect(result.score).toBe(0);
      expect(result.isScoreAvailable).toBe(false);
      expect(result.feedback.some((fb) => fb.includes("Key joint required for this pose is occluded"))).toBe(true);
    });

    it("evaluates with mirroring enabled when user is using selfie camera", () => {
      const fullStanding = POSE_REFERENCE_DATASET[0].landmarks;
      const refRecord = POSE_REFERENCE_DATASET[0];

      // Pass mirrored landmarks with isMirrored: true
      const mirroredUser = mirrorLandmarks(fullStanding);

      const result = comparePoseToReference(mirroredUser, refRecord.landmarks, {
        isMirrored: true,
        requiredLandmarks: refRecord.requiredLandmarks,
        requiredJoints: refRecord.requiredJoints,
      });

      expect(result.score).toBeGreaterThanOrEqual(80);
      expect(result.isScoreAvailable).toBe(true);
    });
  });
});
