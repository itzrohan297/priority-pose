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
import { classifyPose } from "@/lib/camera/poseMatcher";

describe("Pose Intelligence & Dataset Layer", () => {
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
  });

  describe("splitDataset", () => {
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

  describe("calculatePCK (Percentage of Correct Keypoints)", () => {
    it("yields 100% for identical landmark sets", () => {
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
  });

  describe("calculateMeanAngularError", () => {
    it("calculates exact mean error across joints", () => {
      const anglesA = { elbow: 90, knee: 180, shoulder: 45 };
      const anglesB = { elbow: 100, knee: 170, shoulder: 45 }; // diffs: 10, 10, 0 -> avg 6.7
      const mae = calculateMeanAngularError(anglesA, anglesB);
      expect(mae).toBe(6.7);
    });

    it("handles null or missing joints gracefully", () => {
      const anglesA = { elbow: 90, knee: null };
      const anglesB = { elbow: 100, knee: 180 };
      const mae = calculateMeanAngularError(anglesA, anglesB);
      expect(mae).toBe(10);
    });
  });

  describe("evaluateClassifier", () => {
    it("evaluates classifyPose across the canonical benchmark", () => {
      const dataset = createCanonicalBenchmarkDataset();
      const metrics = evaluateClassifier(dataset.samples, classifyPose);

      expect(metrics.totalEvaluated).toBe(dataset.samples.length);
      expect(metrics.accuracy).toBeGreaterThanOrEqual(0.8);
      expect(metrics.perClassMetrics.standing?.precision).toBeGreaterThan(0);
      expect(metrics.perClassMetrics.sitting?.f1Score).toBeGreaterThan(0);
    });
  });
});
