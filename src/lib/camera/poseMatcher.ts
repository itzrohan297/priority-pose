/**
 * poseMatcher.ts — Real MediaPipe Landmark Matching, Angle Computation & Pose Classification
 *
 * Deterministic mathematical pose intelligence for Camera Studio.
 * Zero LLM overhead per frame: runs 60fps in browser client.
 */

export interface Landmark {
  x: number;  // 0..1 normalized to frame width
  y: number;  // 0..1 normalized to frame height
  z?: number; // relative depth
  visibility?: number; // 0..1 detection confidence
}

// 33-point MediaPipe BlazePose landmark indices
export const LM = {
  NOSE: 0,
  LEFT_EYE_INNER: 1, LEFT_EYE: 2, LEFT_EYE_OUTER: 3,
  RIGHT_EYE_INNER: 4, RIGHT_EYE: 5, RIGHT_EYE_OUTER: 6,
  LEFT_EAR: 7, RIGHT_EAR: 8,
  MOUTH_LEFT: 9, MOUTH_RIGHT: 10,
  LEFT_SHOULDER: 11, RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13, RIGHT_ELBOW: 14,
  LEFT_WRIST: 15, RIGHT_WRIST: 16,
  LEFT_PINKY: 17, RIGHT_PINKY: 18,
  LEFT_INDEX: 19, RIGHT_INDEX: 20,
  LEFT_THUMB: 21, RIGHT_THUMB: 22,
  LEFT_HIP: 23, RIGHT_HIP: 24,
  LEFT_KNEE: 25, RIGHT_KNEE: 26,
  LEFT_ANKLE: 27, RIGHT_ANKLE: 28,
  LEFT_HEEL: 29, RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31, RIGHT_FOOT_INDEX: 32,
} as const;

// Skeleton connections for drawing
export const POSE_CONNECTIONS: [number, number][] = [
  [LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER],
  [LM.LEFT_SHOULDER, LM.LEFT_ELBOW],
  [LM.LEFT_ELBOW, LM.LEFT_WRIST],
  [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW],
  [LM.RIGHT_ELBOW, LM.RIGHT_WRIST],
  [LM.LEFT_SHOULDER, LM.LEFT_HIP],
  [LM.RIGHT_SHOULDER, LM.RIGHT_HIP],
  [LM.LEFT_HIP, LM.RIGHT_HIP],
  [LM.LEFT_HIP, LM.LEFT_KNEE],
  [LM.LEFT_KNEE, LM.LEFT_ANKLE],
  [LM.RIGHT_HIP, LM.RIGHT_KNEE],
  [LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
  [LM.NOSE, LM.LEFT_SHOULDER],
  [LM.NOSE, LM.RIGHT_SHOULDER],
];

export type PoseCategoryType = "standing" | "sitting" | "leaning" | "walking" | "dynamic" | "unknown";

export interface PoseClassification {
  type: PoseCategoryType;
  confidence: number;
  reason: string;
  isTorsoUpright: boolean;
  hipKneeAlignment: "extended" | "flexed" | "asymmetric";
}

export interface JointAngleSet {
  leftElbow: number | null;
  rightElbow: number | null;
  leftShoulder: number | null;
  rightShoulder: number | null;
  leftHip: number | null;
  rightHip: number | null;
  leftKnee: number | null;
  rightKnee: number | null;
  spineAngle: number | null;
  shoulderTilt: number | null;
}

export interface PoseMatchResult {
  score: number;                     // 0..100
  feedback: string[];                // Actionable advice
  isCompleteBody: boolean;           // True if enough key landmarks are visible
  classification: PoseClassification;
  matchQuality: "perfect" | "close" | "moderate" | "poor";
  jointDifferences: Partial<Record<keyof JointAngleSet, number>>;
}

// ── Landmark Vector Normalization ─────────────────────────────────────────────

/**
 * Normalizes landmark vectors to make them translation- and scale-invariant.
 * Centered at torso center (hip midpoint), scaled by torso length (mid-hip to mid-shoulder).
 */
export function normalizeLandmarks(landmarks: Landmark[]): Landmark[] {
  if (!landmarks || landmarks.length === 0) return [];

  const leftHip = landmarks[LM.LEFT_HIP];
  const rightHip = landmarks[LM.RIGHT_HIP];
  const leftShoulder = landmarks[LM.LEFT_SHOULDER];
  const rightShoulder = landmarks[LM.RIGHT_SHOULDER];

  // Determine origin (torso center)
  let originX = 0.5;
  let originY = 0.5;
  if (leftHip && rightHip) {
    originX = (leftHip.x + rightHip.x) / 2;
    originY = (leftHip.y + rightHip.y) / 2;
  } else if (leftShoulder && rightShoulder) {
    originX = (leftShoulder.x + rightShoulder.x) / 2;
    originY = (leftShoulder.y + rightShoulder.y) / 2;
  }

  // Determine scale factor (torso height or shoulder width)
  let scale = 1.0;
  if (leftHip && rightHip && leftShoulder && rightShoulder) {
    const midShoulderY = (leftShoulder.y + rightShoulder.y) / 2;
    const midHipY = (leftHip.y + rightHip.y) / 2;
    const torsoHeight = Math.abs(midHipY - midShoulderY);
    if (torsoHeight > 0.05) {
      scale = torsoHeight;
    }
  } else if (leftShoulder && rightShoulder) {
    const shoulderWidth = Math.hypot(leftShoulder.x - rightShoulder.x, leftShoulder.y - rightShoulder.y);
    if (shoulderWidth > 0.05) {
      scale = shoulderWidth;
    }
  }

  return landmarks.map((lm) => ({
    x: (lm.x - originX) / scale,
    y: (lm.y - originY) / scale,
    z: lm.z !== undefined ? lm.z / scale : undefined,
    visibility: lm.visibility,
  }));
}

// ── Joint Angle Calculation ───────────────────────────────────────────────────

/**
 * Calculates planar joint angle in degrees at vertex point B between rays B->A and B->C.
 * Returns value between 0° and 180°.
 */
export function calculateAngle(a: Landmark, b: Landmark, c: Landmark): number {
  const ab = { x: a.x - b.x, y: a.y - b.y };
  const cb = { x: c.x - b.x, y: c.y - b.y };

  const dot = ab.x * cb.x + ab.y * cb.y;
  const magAB = Math.hypot(ab.x, ab.y);
  const magCB = Math.hypot(cb.x, cb.y);

  if (magAB === 0 || magCB === 0) return 0;

  const cosAngle = Math.max(-1, Math.min(1, dot / (magAB * magCB)));
  return Math.round((Math.acos(cosAngle) * 180) / Math.PI);
}

const isVisible = (lm?: Landmark, minConfidence = 0.45): boolean => {
  if (!lm) return false;
  return (lm.visibility ?? 1) >= minConfidence;
};

/**
 * Computes all key anatomical joint angles from a set of landmarks.
 */
export function extractJointAngles(lms: Landmark[], minConfidence = 0.45): JointAngleSet {
  const angle = (aIdx: number, bIdx: number, cIdx: number): number | null => {
    const a = lms[aIdx];
    const b = lms[bIdx];
    const c = lms[cIdx];
    if (isVisible(a, minConfidence) && isVisible(b, minConfidence) && isVisible(c, minConfidence)) {
      return calculateAngle(a, b, c);
    }
    return null;
  };

  // Spine angle (deviation from vertical 90°)
  let spineAngle: number | null = null;
  const ls = lms[LM.LEFT_SHOULDER];
  const rs = lms[LM.RIGHT_SHOULDER];
  const lh = lms[LM.LEFT_HIP];
  const rh = lms[LM.RIGHT_HIP];

  if (isVisible(ls, minConfidence) && isVisible(rs, minConfidence) && isVisible(lh, minConfidence) && isVisible(rh, minConfidence)) {
    const midShoulderX = (ls.x + rs.x) / 2;
    const midShoulderY = (ls.y + rs.y) / 2;
    const midHipX = (lh.x + rh.x) / 2;
    const midHipY = (lh.y + rh.y) / 2;

    const dx = midShoulderX - midHipX;
    const dy = midShoulderY - midHipY; // dy is negative since y goes down
    const angleFromVertical = Math.abs((Math.atan2(dx, -dy) * 180) / Math.PI);
    spineAngle = Math.round(angleFromVertical);
  }

  // Shoulder tilt (horizontal level: 0° is perfectly level)
  let shoulderTilt: number | null = null;
  if (isVisible(ls, minConfidence) && isVisible(rs, minConfidence)) {
    const dy = ls.y - rs.y;
    const dx = ls.x - rs.x;
    shoulderTilt = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
  }

  return {
    leftElbow: angle(LM.LEFT_SHOULDER, LM.LEFT_ELBOW, LM.LEFT_WRIST),
    rightElbow: angle(LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST),
    leftShoulder: angle(LM.LEFT_HIP, LM.LEFT_SHOULDER, LM.LEFT_ELBOW),
    rightShoulder: angle(LM.RIGHT_HIP, LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW),
    leftHip: angle(LM.LEFT_SHOULDER, LM.LEFT_HIP, LM.LEFT_KNEE),
    rightHip: angle(LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_KNEE),
    leftKnee: angle(LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE),
    rightKnee: angle(LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE),
    spineAngle,
    shoulderTilt,
  };
}

// ── Pose Classification ───────────────────────────────────────────────────────

/**
 * Deterministically classifies the body pose into standing, sitting, leaning, or dynamic/walking.
 */
export function classifyPose(lms: Landmark[]): PoseClassification {
  if (!lms || lms.length < 25) {
    return {
      type: "unknown",
      confidence: 0,
      reason: "Insufficient landmarks detected",
      isTorsoUpright: false,
      hipKneeAlignment: "extended",
    };
  }

  const angles = extractJointAngles(lms, 0.4);
  const ls = lms[LM.LEFT_SHOULDER];
  const rs = lms[LM.RIGHT_SHOULDER];
  const lh = lms[LM.LEFT_HIP];
  const rh = lms[LM.RIGHT_HIP];
  const lk = lms[LM.LEFT_KNEE];
  const rk = lms[LM.RIGHT_KNEE];

  const hasLowerBody = isVisible(lk) || isVisible(rk);
  const spineTilt = angles.spineAngle ?? 0;
  const isUpright = spineTilt < 14;

  // 1. Check Sitting: hips and knees flexed significantly (< 130°) and hip-to-knee vertical drop is small
  if (hasLowerBody) {
    const lkAngle = angles.leftKnee;
    const rkAngle = angles.rightKnee;
    const lhAngle = angles.leftHip;
    const rhAngle = angles.rightHip;

    const isKneeBent = (lkAngle !== null && lkAngle < 135) || (rkAngle !== null && rkAngle < 135);
    const isHipBent = (lhAngle !== null && lhAngle < 135) || (rhAngle !== null && rhAngle < 135);

    if (isKneeBent && isHipBent) {
      return {
        type: "sitting",
        confidence: 0.88,
        reason: "Hips and knees are flexed in a seated geometry",
        isTorsoUpright: isUpright,
        hipKneeAlignment: "flexed",
      };
    }
  }

  // 2. Check Leaning: spine tilt > 14° from vertical or significant shoulder/hip tilt asymmetry
  if (spineTilt >= 14) {
    return {
      type: "leaning",
      confidence: Math.min(0.95, 0.6 + spineTilt * 0.015),
      reason: `Torso tilted by ${spineTilt}° from vertical`,
      isTorsoUpright: false,
      hipKneeAlignment: "extended",
    };
  }

  // 3. Check Walking / Dynamic: knee angles, hip angles or leg stride asymmetrical
  if (hasLowerBody) {
    const la = lms[LM.LEFT_ANKLE];
    const ra = lms[LM.RIGHT_ANKLE];
    const kneeDiff = angles.leftKnee !== null && angles.rightKnee !== null ? Math.abs(angles.leftKnee - angles.rightKnee) : 0;
    const hipDiff = angles.leftHip !== null && angles.rightHip !== null ? Math.abs(angles.leftHip - angles.rightHip) : 0;
    const strideDiff = isVisible(la) && isVisible(ra) ? Math.abs(la.x - ra.x) : 0;

    if (kneeDiff > 20 || hipDiff > 14 || strideDiff > 0.25) {
      return {
        type: "walking",
        confidence: 0.84,
        reason: "Asymmetric leg positioning or wide stride indicating dynamic step",
        isTorsoUpright: isUpright,
        hipKneeAlignment: "asymmetric",
      };
    }
  }

  // 4. Standing: knees and hips extended
  return {
    type: "standing",
    confidence: 0.85,
    reason: "Upright spine and extended hip/knee geometry",
    isTorsoUpright: isUpright,
    hipKneeAlignment: "extended",
  };
}

// ── Target Reference Comparison & Scoring ─────────────────────────────────────

/**
 * Checks if sufficient key landmarks are visible to give an honest, non-misleading score.
 */
export function checkBodyCompleteness(landmarks: Landmark[]): { isComplete: boolean; reason?: string } {
  if (!landmarks || landmarks.length < 25) {
    return { isComplete: false, reason: "Stand further back so your body is in the frame" };
  }

  const nose = landmarks[LM.NOSE];
  const ls = landmarks[LM.LEFT_SHOULDER];
  const rs = landmarks[LM.RIGHT_SHOULDER];
  const lh = landmarks[LM.LEFT_HIP];
  const rh = landmarks[LM.RIGHT_HIP];

  if (!isVisible(nose, 0.4)) {
    return { isComplete: false, reason: "Face/head not clearly detected" };
  }

  if (!isVisible(ls, 0.4) || !isVisible(rs, 0.4)) {
    return { isComplete: false, reason: "Both shoulders must be visible in frame" };
  }

  if (!isVisible(lh, 0.35) && !isVisible(rh, 0.35)) {
    return { isComplete: false, reason: "Lower torso not detected — step back slightly" };
  }

  return { isComplete: true };
}

/**
 * Compares detected live landmarks to a reference pose landmark set.
 * Returns a 0..100 similarity score, classification, and targeted posture corrections.
 */
export function comparePoseToReference(
  detected: Landmark[],
  reference?: Landmark[]
): PoseMatchResult {
  const completeness = checkBodyCompleteness(detected);
  const classification = classifyPose(detected);

  if (!completeness.isComplete) {
    return {
      score: 0,
      feedback: [completeness.reason || "Step back so your full body is visible"],
      isCompleteBody: false,
      classification,
      matchQuality: "poor",
      jointDifferences: {},
    };
  }

  const detectedAngles = extractJointAngles(detected, 0.4);
  const feedback: string[] = [];
  const jointDiffs: Partial<Record<keyof JointAngleSet, number>> = {};

  // If no reference is provided, perform anatomical posture analysis
  if (!reference || reference.length === 0) {
    return evaluateAnatomicalPosture(detected, detectedAngles, classification);
  }

  const refAngles = extractJointAngles(reference, 0.2);

  // Compare each joint angle
  const angleKeys: (keyof JointAngleSet)[] = [
    "leftElbow", "rightElbow",
    "leftShoulder", "rightShoulder",
    "leftHip", "rightHip",
    "leftKnee", "rightKnee",
  ];

  let totalAngleScore = 0;
  let angleCount = 0;

  for (const key of angleKeys) {
    const detVal = detectedAngles[key];
    const refVal = refAngles[key];

    if (detVal !== null && refVal !== null) {
      const diff = Math.abs(detVal - refVal);
      jointDiffs[key] = diff;

      // Angular score: 0° diff = 100, 40° diff = 0
      const score = Math.max(0, 100 - diff * 2.5);
      totalAngleScore += score;
      angleCount++;

      // Formulate feedback for top mismatches
      if (diff > 25) {
        if (key === "leftElbow") {
          feedback.push(detVal < refVal ? "Extend your left arm a bit more" : "Bend your left elbow more");
        } else if (key === "rightElbow") {
          feedback.push(detVal < refVal ? "Extend your right arm a bit more" : "Bend your right elbow more");
        } else if (key === "leftShoulder") {
          feedback.push(detVal < refVal ? "Raise your left arm outward" : "Lower your left arm closer to body");
        } else if (key === "rightShoulder") {
          feedback.push(detVal < refVal ? "Raise your right arm outward" : "Lower your right arm closer to body");
        } else if (key === "leftKnee" || key === "rightKnee") {
          feedback.push("Adjust your knee bend to match the pose silhouette");
        }
      }
    }
  }

  // Normalized landmark position distance (for wrist & hand placement)
  const normDetected = normalizeLandmarks(detected);
  const normReference = normalizeLandmarks(reference);

  let positionScore = 100;
  const keyPoints = [LM.LEFT_WRIST, LM.RIGHT_WRIST, LM.NOSE, LM.LEFT_ELBOW, LM.RIGHT_ELBOW];
  let distCount = 0;
  let totalDist = 0;

  for (const idx of keyPoints) {
    const d = normDetected[idx];
    const r = normReference[idx];
    if (d && r && (d.visibility ?? 1) > 0.4) {
      const dist = Math.hypot(d.x - r.x, d.y - r.y);
      totalDist += dist;
      distCount++;
    }
  }

  if (distCount > 0) {
    const avgDist = totalDist / distCount;
    positionScore = Math.max(0, Math.min(100, 100 - avgDist * 140));
  }

  const avgAngleScore = angleCount > 0 ? totalAngleScore / angleCount : 75;
  const finalScore = Math.round(avgAngleScore * 0.65 + positionScore * 0.35);

  let matchQuality: PoseMatchResult["matchQuality"] = "poor";
  if (finalScore >= 85) matchQuality = "perfect";
  else if (finalScore >= 70) matchQuality = "close";
  else if (finalScore >= 50) matchQuality = "moderate";

  if (feedback.length === 0) {
    if (finalScore >= 80) feedback.push("Excellent pose alignment! Hold steady");
    else feedback.push("Good alignment — make minor adjustments to arms");
  }

  return {
    score: Math.min(100, Math.max(0, finalScore)),
    feedback: feedback.slice(0, 2),
    isCompleteBody: true,
    classification,
    matchQuality,
    jointDifferences: jointDiffs,
  };
}

/**
 * General anatomical posture analysis when no specific reference pose is supplied.
 */
function evaluateAnatomicalPosture(
  detected: Landmark[],
  angles: JointAngleSet,
  classification: PoseClassification
): PoseMatchResult {
  const feedback: string[] = [];
  let score = 85;

  // 1. Shoulder level check
  const ls = detected[LM.LEFT_SHOULDER];
  const rs = detected[LM.RIGHT_SHOULDER];
  if (ls && rs && isVisible(ls) && isVisible(rs)) {
    const shoulderDiff = Math.abs(ls.y - rs.y);
    if (shoulderDiff > 0.05) {
      score -= Math.round(shoulderDiff * 300);
      if (ls.y > rs.y) feedback.push("Lower your left shoulder slightly");
      else feedback.push("Lower your right shoulder slightly");
    }
  }

  // 2. Head alignment
  const nose = detected[LM.NOSE];
  const le = detected[LM.LEFT_EAR];
  const re = detected[LM.RIGHT_EAR];
  if (nose && le && re && isVisible(nose) && isVisible(le) && isVisible(re)) {
    const earMidX = (le.x + re.x) / 2;
    const headTilt = Math.abs(nose.x - earMidX);
    if (headTilt > 0.04) {
      score -= 10;
      feedback.push(nose.x < earMidX ? "Turn your face slightly right" : "Turn your face slightly left");
    }
  }

  // 3. Spine posture
  if (angles.spineAngle !== null && angles.spineAngle > 12 && classification.type === "standing") {
    score -= 15;
    feedback.push("Straighten your posture and pull shoulders back");
  }

  if (feedback.length === 0) {
    feedback.push("Great posture! Relax your shoulders and hold steady");
  }

  const finalScore = Math.min(100, Math.max(30, score));
  return {
    score: finalScore,
    feedback: feedback.slice(0, 2),
    isCompleteBody: true,
    classification,
    matchQuality: finalScore >= 80 ? "close" : "moderate",
    jointDifferences: {},
  };
}
