/**
 * poseMatcher.ts — Real MediaPipe Landmark Matching, Angle Computation,
 * Framing Guidance, Orientation Detection & Honest Pose Classification.
 *
 * Deterministic mathematical pose intelligence for Camera Studio.
 * Zero LLM overhead per frame: runs 60fps in browser client.
 * Strictly honest scoring: never awards default/fake scores when landmarks
 * or required joints are missing or occluded.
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

export type PoseCategoryType = "standing" | "sitting" | "leaning" | "walking" | "dynamic" | "supported" | "unknown";
export type BodyOrientation = "front" | "three_quarter" | "side_left" | "side_right";

export interface PoseClassification {
  type: PoseCategoryType;
  confidence: number;
  reason: string;
  isTorsoUpright: boolean;
  hipKneeAlignment: "extended" | "flexed" | "asymmetric";
  orientation: BodyOrientation;
  isInsufficientData: boolean;
}

export interface FramingGuidance {
  status: "optimal" | "too_close" | "too_far" | "off_center_left" | "off_center_right" | "feet_cut_off" | "head_cut_off" | "no_body";
  message: string;
  isOptimal: boolean;
  bounds?: { minX: number; maxX: number; minY: number; maxY: number };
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
  score: number;                     // 0..100 (0 when measurements cannot be evaluated honestly)
  scoreConfidence: number;           // 0..1 confidence of the calculated score
  isScoreAvailable: boolean;         // false when critical measurements cannot be evaluated
  feedback: string[];                // Actionable advice
  isCompleteBody: boolean;           // True if enough key landmarks are visible
  classification: PoseClassification;
  matchQuality: "perfect" | "close" | "moderate" | "poor";
  jointDifferences: Partial<Record<keyof JointAngleSet, number>>;
  framing: FramingGuidance;
  occludedLimbs: string[];
}

export const isVisible = (lm?: Landmark, minConfidence = 0.45): boolean => {
  if (!lm) return false;
  return (lm.visibility ?? 1) >= minConfidence;
};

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

// ── Landmark Vector Mirroring ─────────────────────────────────────────────────

/**
 * Horizontally mirrors landmark coordinates (x -> 1 - x) and swaps corresponding
 * left/right anatomical landmark pairs for camera selfie/environment alignment.
 */
export function mirrorLandmarks(landmarks: Landmark[]): Landmark[] {
  if (!landmarks || landmarks.length === 0) return [];
  const mirrored: Landmark[] = new Array(landmarks.length);

  const swapPairs: [number, number][] = [
    [LM.LEFT_EYE_INNER, LM.RIGHT_EYE_INNER],
    [LM.LEFT_EYE, LM.RIGHT_EYE],
    [LM.LEFT_EYE_OUTER, LM.RIGHT_EYE_OUTER],
    [LM.LEFT_EAR, LM.RIGHT_EAR],
    [LM.MOUTH_LEFT, LM.MOUTH_RIGHT],
    [LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER],
    [LM.LEFT_ELBOW, LM.RIGHT_ELBOW],
    [LM.LEFT_WRIST, LM.RIGHT_WRIST],
    [LM.LEFT_PINKY, LM.RIGHT_PINKY],
    [LM.LEFT_INDEX, LM.RIGHT_INDEX],
    [LM.LEFT_THUMB, LM.RIGHT_THUMB],
    [LM.LEFT_HIP, LM.RIGHT_HIP],
    [LM.LEFT_KNEE, LM.RIGHT_KNEE],
    [LM.LEFT_ANKLE, LM.RIGHT_ANKLE],
    [LM.LEFT_HEEL, LM.RIGHT_HEEL],
    [LM.LEFT_FOOT_INDEX, LM.RIGHT_FOOT_INDEX],
  ];

  const swappedIndices = new Set<number>();
  for (const [left, right] of swapPairs) {
    swappedIndices.add(left);
    swappedIndices.add(right);
    const lmL = landmarks[left];
    const lmR = landmarks[right];
    mirrored[left] = lmR ? { ...lmR, x: 1 - lmR.x } : { x: 0, y: 0, visibility: 0 };
    mirrored[right] = lmL ? { ...lmL, x: 1 - lmL.x } : { x: 0, y: 0, visibility: 0 };
  }

  for (let i = 0; i < landmarks.length; i++) {
    if (!swappedIndices.has(i)) {
      const lm = landmarks[i];
      mirrored[i] = lm ? { ...lm, x: 1 - lm.x } : { x: 0, y: 0, visibility: 0 };
    }
  }

  return mirrored;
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
    const dy = midShoulderY - midHipY;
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

/**
 * Returns minimum detection confidence of the 3 landmarks forming a joint.
 */
function getJointConfidence(lms: Landmark[], key: keyof JointAngleSet): number {
  const jointIndices: Record<keyof JointAngleSet, [number, number, number] | null> = {
    leftElbow: [LM.LEFT_SHOULDER, LM.LEFT_ELBOW, LM.LEFT_WRIST],
    rightElbow: [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST],
    leftShoulder: [LM.LEFT_HIP, LM.LEFT_SHOULDER, LM.LEFT_ELBOW],
    rightShoulder: [LM.RIGHT_HIP, LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW],
    leftHip: [LM.LEFT_SHOULDER, LM.LEFT_HIP, LM.LEFT_KNEE],
    rightHip: [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_KNEE],
    leftKnee: [LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE],
    rightKnee: [LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
    spineAngle: null,
    shoulderTilt: null,
  };

  const indices = jointIndices[key];
  if (!indices) return 0.5;

  const [aIdx, bIdx, cIdx] = indices;
  const a = lms[aIdx];
  const b = lms[bIdx];
  const c = lms[cIdx];
  if (!a || !b || !c) return 0;

  return Math.min(a.visibility ?? 1, b.visibility ?? 1, c.visibility ?? 1);
}

function formatJointName(key: string): string {
  switch (key) {
    case "leftElbow": return "left elbow";
    case "rightElbow": return "right elbow";
    case "leftShoulder": return "left shoulder";
    case "rightShoulder": return "right shoulder";
    case "leftHip": return "left hip";
    case "rightHip": return "right hip";
    case "leftKnee": return "left knee";
    case "rightKnee": return "right knee";
    default: return key;
  }
}

// ── Body Orientation Detection ────────────────────────────────────────────────

/**
 * Detects whether the user is facing front, three-quarter (45°), or side profile.
 * Evaluates shoulder compression relative to torso length and face landmark visibility.
 */
export function detectBodyOrientation(lms: Landmark[]): { orientation: BodyOrientation; confidence: number; ratio: number } {
  if (!lms || lms.length < 15) {
    return { orientation: "front", confidence: 0, ratio: 1.0 };
  }

  const ls = lms[LM.LEFT_SHOULDER];
  const rs = lms[LM.RIGHT_SHOULDER];
  const lh = lms[LM.LEFT_HIP];
  const rh = lms[LM.RIGHT_HIP];
  const nose = lms[LM.NOSE];
  const le = lms[LM.LEFT_EAR];
  const re = lms[LM.RIGHT_EAR];

  if (!ls || !rs || !lh || !rh) {
    return { orientation: "front", confidence: 0.5, ratio: 1.0 };
  }

  const shoulderWidth = Math.hypot(ls.x - rs.x, ls.y - rs.y);
  const midShoulderY = (ls.y + rs.y) / 2;
  const midHipY = (lh.y + rh.y) / 2;
  const torsoHeight = Math.max(0.1, Math.abs(midHipY - midShoulderY));

  const ratio = shoulderWidth / torsoHeight;

  // Front facing: shoulders are wide relative to torso
  if (ratio > 0.65) {
    return { orientation: "front", confidence: Math.min(0.98, ratio), ratio };
  }

  // Side profile: shoulders compressed
  if (ratio < 0.35) {
    let isLeftSide = false;
    if (nose && isVisible(nose)) {
      isLeftSide = nose.x < ((ls.x + rs.x) / 2);
    } else if (le && re) {
      isLeftSide = (le.visibility ?? 1) > (re.visibility ?? 1);
    }
    const side: BodyOrientation = isLeftSide ? "side_left" : "side_right";
    return { orientation: side, confidence: 0.88, ratio };
  }

  // Three-quarter view (45° angle)
  return { orientation: "three_quarter", confidence: 0.82, ratio };
}

// ── Framing & Safe Margins Guidance ──────────────────────────────────────────

/**
 * Analyzes video framing to ensure the entire body remains visible within the camera view.
 * Identifies if user is too close, too far, clipped by edge, or off-center.
 */
export function checkFramingGuidance(landmarks: Landmark[]): FramingGuidance {
  if (!landmarks || landmarks.length < 15) {
    return {
      status: "no_body",
      message: "No person detected — step in front of camera",
      isOptimal: false,
    };
  }

  // Find bounding box of visible landmarks
  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  let visibleCount = 0;

  for (const lm of landmarks) {
    if (isVisible(lm, 0.35)) {
      visibleCount++;
      if (lm.x < minX) minX = lm.x;
      if (lm.x > maxX) maxX = lm.x;
      if (lm.y < minY) minY = lm.y;
      if (lm.y > maxY) maxY = lm.y;
    }
  }

  if (visibleCount < 8) {
    return {
      status: "no_body",
      message: "Body partially detected — step into camera view",
      isOptimal: false,
    };
  }

  const bounds = { minX, maxX, minY, maxY };
  const height = maxY - minY;
  const centerX = (minX + maxX) / 2;

  // 1. Check head cut off (touching top boundary)
  const nose = landmarks[LM.NOSE];
  if (minY < 0.03 || (nose && isVisible(nose) && nose.y < 0.05)) {
    return {
      status: "head_cut_off",
      message: "Tilt camera up or step back — head cut off at top",
      isOptimal: false,
      bounds,
    };
  }

  // 2. Check feet cut off (touching bottom boundary while ankles/knees detected)
  const la = landmarks[LM.LEFT_ANKLE];
  const ra = landmarks[LM.RIGHT_ANKLE];
  const hasAnkles = isVisible(la, 0.35) || isVisible(ra, 0.35);
  if (maxY > 0.96 && hasAnkles) {
    return {
      status: "feet_cut_off",
      message: "Step backwards so your feet remain inside the frame",
      isOptimal: false,
      bounds,
    };
  }

  // 3. Check too close (occupying too much vertical frame)
  if (height > 0.88) {
    return {
      status: "too_close",
      message: "Step backwards — you are too close to the camera",
      isOptimal: false,
      bounds,
    };
  }

  // 4. Check too far
  if (height < 0.32) {
    return {
      status: "too_far",
      message: "Move closer to the camera for clearer pose detection",
      isOptimal: false,
      bounds,
    };
  }

  // 5. Check off-center horizontal alignment
  if (centerX < 0.32) {
    return {
      status: "off_center_left",
      message: "Move to your right to center yourself in the frame",
      isOptimal: false,
      bounds,
    };
  }
  if (centerX > 0.68) {
    return {
      status: "off_center_right",
      message: "Move to your left to center yourself in the frame",
      isOptimal: false,
      bounds,
    };
  }

  return {
    status: "optimal",
    message: "Perfect camera framing — hold steady",
    isOptimal: true,
    bounds,
  };
}

// ── Occlusion Detection ───────────────────────────────────────────────────────

/**
 * Honestly identifies which limbs or key body anchors are occluded or missing.
 */
export function detectOccludedLimbs(landmarks: Landmark[]): string[] {
  if (!landmarks || landmarks.length < 25) {
    return ["Full body not detected"];
  }

  const occlusions: string[] = [];

  const lw = landmarks[LM.LEFT_WRIST];
  const rw = landmarks[LM.RIGHT_WRIST];
  const le = landmarks[LM.LEFT_ELBOW];
  const re = landmarks[LM.RIGHT_ELBOW];
  const lk = landmarks[LM.LEFT_KNEE];
  const rk = landmarks[LM.RIGHT_KNEE];
  const la = landmarks[LM.LEFT_ANKLE];
  const ra = landmarks[LM.RIGHT_ANKLE];

  // Arms:
  if (!isVisible(lw) && !isVisible(le)) {
    occlusions.push("Left arm occluded");
  } else if (!isVisible(lw)) {
    occlusions.push("Left wrist / hand occluded");
  }

  if (!isVisible(rw) && !isVisible(re)) {
    occlusions.push("Right arm occluded");
  } else if (!isVisible(rw)) {
    occlusions.push("Right wrist / hand occluded");
  }

  // Knees / lower body:
  if (!isVisible(lk) && !isVisible(rk)) {
    occlusions.push("Knees / lower body occluded");
  } else if (!isVisible(lk)) {
    occlusions.push("Left knee occluded");
  } else if (!isVisible(rk)) {
    occlusions.push("Right knee occluded");
  }

  // Feet / ankles:
  if (!isVisible(la) && !isVisible(ra) && (isVisible(lk) || isVisible(rk))) {
    occlusions.push("Feet / ankles not visible");
  } else if (!isVisible(la) && isVisible(ra)) {
    occlusions.push("Left foot / ankle occluded");
  } else if (!isVisible(ra) && isVisible(la)) {
    occlusions.push("Right foot / ankle occluded");
  }

  return occlusions;
}

// ── Pose Classification ───────────────────────────────────────────────────────

/**
 * Deterministically classifies the body pose into standing, sitting, leaning, or dynamic/walking,
 * including 3D orientation.
 */
export function classifyPose(lms: Landmark[]): PoseClassification {
  if (!lms || lms.length < 25) {
    return {
      type: "unknown",
      confidence: 0,
      reason: "Insufficient landmarks detected",
      isTorsoUpright: false,
      hipKneeAlignment: "extended",
      orientation: "front",
      isInsufficientData: true,
    };
  }

  const ls = lms[LM.LEFT_SHOULDER];
  const rs = lms[LM.RIGHT_SHOULDER];
  const lh = lms[LM.LEFT_HIP];
  const rh = lms[LM.RIGHT_HIP];

  if (!isVisible(ls, 0.35) || !isVisible(rs, 0.35) || (!isVisible(lh, 0.3) && !isVisible(rh, 0.3))) {
    return {
      type: "unknown",
      confidence: 0.1,
      reason: "Critical torso landmarks occluded or out of frame",
      isTorsoUpright: false,
      hipKneeAlignment: "extended",
      orientation: "front",
      isInsufficientData: true,
    };
  }

  const angles = extractJointAngles(lms, 0.4);
  const orientationData = detectBodyOrientation(lms);
  const lk = lms[LM.LEFT_KNEE];
  const rk = lms[LM.RIGHT_KNEE];
  const lw = lms[LM.LEFT_WRIST];
  const rw = lms[LM.RIGHT_WRIST];

  const hasLowerBody = isVisible(lk) || isVisible(rk);
  const spineTilt = angles.spineAngle ?? 0;
  const isUpright = spineTilt < 14;

  // 1. Check Supported Ground / Meditative Postures (e.g. Lotus, meditation with wide knees)
  if (hasLowerBody) {
    const lkAngle = angles.leftKnee;
    const rkAngle = angles.rightKnee;
    const lhAngle = angles.leftHip;
    const rhAngle = angles.rightHip;
    const isKneeBent = (lkAngle !== null && lkAngle < 135) || (rkAngle !== null && rkAngle < 135);
    const isHipBent = (lhAngle !== null && lhAngle < 135) || (rhAngle !== null && rhAngle < 135);

    if (isKneeBent && isHipBent && lk && rk) {
      const kneeSpread = Math.abs(lk.x - rk.x);
      // Lotus / meditation: knees wide spread (> 0.35 of frame) and low to ground
      if (kneeSpread > 0.35) {
        return {
          type: "supported",
          confidence: 0.89,
          reason: "Cross-legged or ground-supported meditative geometry",
          isTorsoUpright: isUpright,
          hipKneeAlignment: "flexed",
          orientation: orientationData.orientation,
          isInsufficientData: false,
        };
      }
    }
  }

  // 2. Check Sitting: hips and knees flexed significantly (< 135°)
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
        orientation: orientationData.orientation,
        isInsufficientData: false,
      };
    }
  }

  // 3. Check Leaning: spine tilt >= 14° from vertical
  if (spineTilt >= 14) {
    return {
      type: "leaning",
      confidence: Math.min(0.95, 0.6 + spineTilt * 0.015),
      reason: `Torso tilted by ${spineTilt}° from vertical`,
      isTorsoUpright: false,
      hipKneeAlignment: "extended",
      orientation: orientationData.orientation,
      isInsufficientData: false,
    };
  }

  // 4. Check Supported Desk Leaning: moderate tilt (8°..13°) with hands resting forward on surface
  if (isVisible(lw) && isVisible(rw) && spineTilt >= 8 && spineTilt < 14) {
    const midShoulderY = (ls.y + rs.y) / 2;
    const midWristY = (lw.y + rw.y) / 2;
    if (midWristY > midShoulderY && Math.abs(midWristY - ((lh?.y ?? 0.5) + (rh?.y ?? 0.5)) / 2) < 0.12) {
      return {
        type: "supported",
        confidence: 0.82,
        reason: "Upper torso supported by hands or arms resting on surface",
        isTorsoUpright: false,
        hipKneeAlignment: "extended",
        orientation: orientationData.orientation,
        isInsufficientData: false,
      };
    }
  }

  // 4. Check Walking / Dynamic: knee angles, hip angles or leg stride asymmetrical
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
        orientation: orientationData.orientation,
        isInsufficientData: false,
      };
    }
  }

  // 5. Standing: knees and hips extended
  return {
    type: "standing",
    confidence: 0.85,
    reason: "Upright spine and extended hip/knee geometry",
    isTorsoUpright: isUpright,
    hipKneeAlignment: "extended",
    orientation: orientationData.orientation,
    isInsufficientData: false,
  };
}

// ── Target Reference Comparison & Scoring ─────────────────────────────────────

/**
 * Checks if sufficient key landmarks are visible to give an honest, non-misleading score.
 * Evaluates pose-specific requirements based on the reference pose when provided.
 */
export function checkBodyCompleteness(
  landmarks: Landmark[],
  reference?: Landmark[]
): { isComplete: boolean; reason?: string } {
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

  if (!isVisible(ls, 0.45) || !isVisible(rs, 0.45)) {
    return { isComplete: false, reason: "Both shoulders must be visible in frame" };
  }

  if (!isVisible(lh, 0.35) && !isVisible(rh, 0.35)) {
    return { isComplete: false, reason: "Lower torso not detected — step back slightly" };
  }

  // Check torso height
  if (ls && rs && lh && rh) {
    const midShoulderY = (ls.y + rs.y) / 2;
    const midHipY = (lh.y + rh.y) / 2;
    const torsoHeight = Math.abs(midHipY - midShoulderY);
    if (torsoHeight < 0.08) {
      return { isComplete: false, reason: "Move closer: body detection too small to accurately score" };
    }
  }

  // Pose-specific completeness check against reference requirements
  if (reference && reference.length >= 25) {
    const refRequiresLeftKnee = (reference[LM.LEFT_KNEE]?.visibility ?? 0) >= 0.5;
    const refRequiresRightKnee = (reference[LM.RIGHT_KNEE]?.visibility ?? 0) >= 0.5;
    const refRequiresLeftAnkle = (reference[LM.LEFT_ANKLE]?.visibility ?? 0) >= 0.5;
    const refRequiresRightAnkle = (reference[LM.RIGHT_ANKLE]?.visibility ?? 0) >= 0.5;

    // Full-body poses requiring lower limbs
    if (refRequiresLeftAnkle || refRequiresRightAnkle || refRequiresLeftKnee || refRequiresRightKnee) {
      const userHasAnyKnee = isVisible(landmarks[LM.LEFT_KNEE], 0.35) || isVisible(landmarks[LM.RIGHT_KNEE], 0.35);
      const userHasAnyAnkle = isVisible(landmarks[LM.LEFT_ANKLE], 0.35) || isVisible(landmarks[LM.RIGHT_ANKLE], 0.35);

      if (!userHasAnyKnee && !userHasAnyAnkle) {
        return { isComplete: false, reason: "Full-body pose: step back so your knees and legs are visible in frame" };
      }

      // Check both ankles independently when reference requires both
      if (refRequiresLeftAnkle && refRequiresRightAnkle) {
        const hasLeftAnkle = isVisible(landmarks[LM.LEFT_ANKLE], 0.35);
        const hasRightAnkle = isVisible(landmarks[LM.RIGHT_ANKLE], 0.35);
        if (!hasLeftAnkle && !hasRightAnkle) {
          return { isComplete: false, reason: "Full-body pose: step back so your knees and legs are visible in frame" };
        }
        if (hasLeftAnkle && !hasRightAnkle) {
          return { isComplete: false, reason: "Right ankle occluded — step back to keep both feet in frame" };
        }
        if (!hasLeftAnkle && hasRightAnkle) {
          return { isComplete: false, reason: "Left ankle occluded — step back to keep both feet in frame" };
        }
      }

      // Check both knees independently when reference requires both
      if (refRequiresLeftKnee && refRequiresRightKnee) {
        const hasLeftKnee = isVisible(landmarks[LM.LEFT_KNEE], 0.35);
        const hasRightKnee = isVisible(landmarks[LM.RIGHT_KNEE], 0.35);
        if (hasLeftKnee && !hasRightKnee) {
          return { isComplete: false, reason: "Right knee occluded — ensure both legs are visible in frame" };
        }
        if (!hasLeftKnee && hasRightKnee) {
          return { isComplete: false, reason: "Left knee occluded — ensure both legs are visible in frame" };
        }
      }
    }

    const refRequiresLeftWrist = (reference[LM.LEFT_WRIST]?.visibility ?? 0) >= 0.5;
    const refRequiresRightWrist = (reference[LM.RIGHT_WRIST]?.visibility ?? 0) >= 0.5;
    const refRequiresLeftElbow = (reference[LM.LEFT_ELBOW]?.visibility ?? 0) >= 0.5;
    const refRequiresRightElbow = (reference[LM.RIGHT_ELBOW]?.visibility ?? 0) >= 0.5;

    if (refRequiresLeftWrist || refRequiresRightWrist || refRequiresLeftElbow || refRequiresRightElbow) {
      const userHasAnyArm = isVisible(landmarks[LM.LEFT_WRIST], 0.35) || isVisible(landmarks[LM.RIGHT_WRIST], 0.35) ||
                            isVisible(landmarks[LM.LEFT_ELBOW], 0.35) || isVisible(landmarks[LM.RIGHT_ELBOW], 0.35);
      if (!userHasAnyArm) {
        return { isComplete: false, reason: "Arms occluded: bring your arms and hands into camera view" };
      }

      // Check wrists independently when reference requires both
      if (refRequiresLeftWrist && refRequiresRightWrist) {
        const hasLeftWrist = isVisible(landmarks[LM.LEFT_WRIST], 0.35);
        const hasRightWrist = isVisible(landmarks[LM.RIGHT_WRIST], 0.35);
        const hasLeftElbow = isVisible(landmarks[LM.LEFT_ELBOW], 0.35);
        const hasRightElbow = isVisible(landmarks[LM.RIGHT_ELBOW], 0.35);

        if (!hasLeftWrist && !hasRightWrist && !hasLeftElbow && !hasRightElbow) {
          return { isComplete: false, reason: "Arms occluded: bring your arms and hands into camera view" };
        }
        if (hasLeftWrist && !hasRightWrist && !hasRightElbow) {
          return { isComplete: false, reason: "Right arm/wrist occluded: bring your right hand into camera view" };
        }
        if (!hasLeftWrist && hasRightWrist && !hasLeftElbow) {
          return { isComplete: false, reason: "Left arm/wrist occluded: bring your left hand into camera view" };
        }
      }
    }
  }

  return { isComplete: true };
}

export interface PoseMatchOptions {
  isMirrored?: boolean;
  requiredLandmarks?: number[];
  requiredJoints?: (keyof JointAngleSet)[];
  poseName?: string;
}

/**
 * Compares detected live landmarks to a reference pose landmark set.
 * Returns a 0..100 similarity score, scoreConfidence, isScoreAvailable,
 * classification, framing analysis, and targeted posture corrections.
 * Strictly honest: Never awards default scores (e.g. 75 or 100) when measurements are missing.
 */
export function comparePoseToReference(
  detected: Landmark[],
  reference?: Landmark[],
  options?: PoseMatchOptions
): PoseMatchResult {
  const userLandmarks = options?.isMirrored ? mirrorLandmarks(detected) : detected;

  // Check custom required landmarks if specified
  if (options?.requiredLandmarks && options.requiredLandmarks.length > 0) {
    for (const reqIdx of options.requiredLandmarks) {
      if (!isVisible(userLandmarks[reqIdx], 0.35)) {
        return {
          score: 0,
          scoreConfidence: 0,
          isScoreAvailable: false,
          feedback: [`Key joint required for this pose is occluded: ${formatJointName(String(reqIdx))}`],
          isCompleteBody: false,
          classification: classifyPose(userLandmarks),
          matchQuality: "poor",
          jointDifferences: {},
          framing: checkFramingGuidance(userLandmarks),
          occludedLimbs: detectOccludedLimbs(userLandmarks),
        };
      }
    }
  }

  const completeness = checkBodyCompleteness(userLandmarks, reference);
  const classification = classifyPose(userLandmarks);
  const framing = checkFramingGuidance(userLandmarks);
  const occludedLimbs = detectOccludedLimbs(userLandmarks);

  // If completeness check fails, return 0 score honestly
  if (!completeness.isComplete) {
    return {
      score: 0,
      scoreConfidence: 0,
      isScoreAvailable: false,
      feedback: [completeness.reason || framing.message || "Step back so your full body is visible"],
      isCompleteBody: false,
      classification,
      matchQuality: "poor",
      jointDifferences: {},
      framing,
      occludedLimbs,
    };
  }

  const detectedAngles = extractJointAngles(userLandmarks, 0.45);
  const feedback: string[] = [];
  const jointDiffs: Partial<Record<keyof JointAngleSet, number>> = {};

  if (!framing.isOptimal && framing.status !== "optimal") {
    feedback.push(framing.message);
  }

  // If no reference is provided, perform anatomical posture analysis
  if (!reference || reference.length === 0) {
    return evaluateAnatomicalPosture(userLandmarks, detectedAngles, classification, framing, occludedLimbs, feedback);
  }

  // Check if reference has valid visible data (not all zeros or unavailable)
  const refHasVisiblePoints = reference.some((r) => (r.visibility ?? 1) > 0.3 && (r.x !== 0 || r.y !== 0));
  if (!refHasVisiblePoints) {
    return {
      score: 0,
      scoreConfidence: 0,
      isScoreAvailable: false,
      feedback: ["Reference pose data is unavailable for comparison"],
      isCompleteBody: false,
      classification,
      matchQuality: "poor",
      jointDifferences: {},
      framing,
      occludedLimbs,
    };
  }

  const refAngles = extractJointAngles(reference, 0.2);
  const refOrientation = detectBodyOrientation(reference);

  // Check orientation match for side-facing / profile poses
  if (refOrientation.orientation !== "front" && classification.orientation !== refOrientation.orientation) {
    if (refOrientation.orientation.includes("side")) {
      feedback.push("Turn sideways (profile view) to match reference pose");
    } else if (refOrientation.orientation === "three_quarter") {
      feedback.push("Turn 45° for a three-quarter angled stance");
    }
  }

  const angleKeys: (keyof JointAngleSet)[] = options?.requiredJoints && options.requiredJoints.length > 0
    ? options.requiredJoints
    : [
        "leftElbow", "rightElbow",
        "leftShoulder", "rightShoulder",
        "leftHip", "rightHip",
        "leftKnee", "rightKnee",
      ];

  let totalRefJoints = 0;
  let validMatchedJoints = 0;
  let weightedAngleScore = 0;
  let totalConfidenceWeight = 0;
  const missingRequiredJoints: string[] = [];

  for (const key of angleKeys) {
    const refVal = refAngles[key];
    const detVal = detectedAngles[key];

    // Only count reference joints that are actually available (visibility >= 0.4)
    const refConf = getJointConfidence(reference, key);
    if (refVal !== null && refConf >= 0.4) {
      totalRefJoints++;
      if (detVal !== null) {
        const conf = getJointConfidence(userLandmarks, key);
        if (conf >= 0.45) {
          const diff = Math.abs(detVal - refVal);
          jointDiffs[key] = diff;

          // Angular score: 0° diff = 100, 40° diff = 0
          const score = Math.max(0, 100 - diff * 2.5);
          weightedAngleScore += score * conf;
          totalConfidenceWeight += conf;
          validMatchedJoints++;

          // Formulate feedback for top mismatches
          if (diff > 25 && feedback.length < 3) {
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
        } else {
          missingRequiredJoints.push(formatJointName(key));
        }
      } else {
        missingRequiredJoints.push(formatJointName(key));
      }
    }
  }

  // Minimum valid joint requirement:
  // Must match at least 2 joints, and at least 50% of the reference's required joints
  const minRequiredJoints = Math.max(2, Math.min(4, Math.ceil(totalRefJoints * 0.5)));
  if (totalRefJoints > 0 && validMatchedJoints < minRequiredJoints) {
    return {
      score: 0,
      scoreConfidence: 0,
      isScoreAvailable: false,
      feedback: [
        `Cannot score pose honestly: required joints occluded (${missingRequiredJoints.slice(0, 2).join(", ")})`,
        "Make your full body visible to begin scoring",
      ],
      isCompleteBody: false,
      classification,
      matchQuality: "poor",
      jointDifferences: jointDiffs,
      framing,
      occludedLimbs,
    };
  }

  // Check spine vertical alignment difference
  if (detectedAngles.spineAngle !== null && refAngles.spineAngle !== null) {
    const spineDiff = Math.abs(detectedAngles.spineAngle - refAngles.spineAngle);
    if (spineDiff > 12 && feedback.length < 3) {
      feedback.push(detectedAngles.spineAngle > refAngles.spineAngle ? "Straighten your back and stand tall" : "Lean your torso slightly to match the angle");
    }
  }

  // Normalized landmark position distance (for wrist & hand placement)
  const normDetected = normalizeLandmarks(userLandmarks);
  const normReference = normalizeLandmarks(reference);

  let positionScore: number | null = null;
  const keyPoints = [LM.LEFT_WRIST, LM.RIGHT_WRIST, LM.NOSE, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, LM.LEFT_ANKLE, LM.RIGHT_ANKLE];
  let distWeightSum = 0;
  let weightedDist = 0;
  let validDistPoints = 0;

  for (const idx of keyPoints) {
    const d = normDetected[idx];
    const r = normReference[idx];
    if (d && r && (d.visibility ?? 1) >= 0.45 && (r.visibility ?? 1) >= 0.4 && (r.x !== 0 || r.y !== 0)) {
      const dist = Math.hypot(d.x - r.x, d.y - r.y);
      const w = Math.min(d.visibility ?? 1, r.visibility ?? 1);
      weightedDist += dist * w;
      distWeightSum += w;
      validDistPoints++;
    }
  }

  if (distWeightSum > 0 && validDistPoints >= 2) {
    const avgDist = weightedDist / distWeightSum;
    positionScore = Math.max(0, Math.min(100, 100 - avgDist * 140));
  }

  // Calculate honest average angle score (NO default 75)
  const avgAngleScore = totalConfidenceWeight > 0 ? weightedAngleScore / totalConfidenceWeight : 0;

  // Composite score: 65% angle + 35% position if position points exist
  let finalScore = 0;
  if (validMatchedJoints >= minRequiredJoints) {
    if (positionScore !== null) {
      finalScore = Math.round(avgAngleScore * 0.65 + positionScore * 0.35);
    } else {
      finalScore = Math.round(avgAngleScore * 0.85);
    }
  }

  // Occlusion penalty: clamp score if limbs are missing
  if (occludedLimbs.length > 0) {
    finalScore = Math.min(finalScore, Math.max(0, 100 - occludedLimbs.length * 20));
  }

  // Score confidence & score availability
  const avgDetConf = validMatchedJoints > 0 ? totalConfidenceWeight / validMatchedJoints : 0;
  const jointRatio = totalRefJoints > 0 ? validMatchedJoints / totalRefJoints : 0;
  const rawConfidence = jointRatio * 0.6 + avgDetConf * 0.4 - occludedLimbs.length * 0.08;
  const scoreConfidence = Math.max(0, Math.min(1, Math.round(rawConfidence * 100) / 100));
  const isScoreAvailable = scoreConfidence >= 0.35 && validMatchedJoints >= minRequiredJoints;

  if (!isScoreAvailable) {
    finalScore = 0;
  }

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
    scoreConfidence,
    isScoreAvailable,
    feedback: feedback.slice(0, 3),
    isCompleteBody: true,
    classification,
    matchQuality,
    jointDifferences: jointDiffs,
    framing,
    occludedLimbs,
  };
}

/**
 * General anatomical posture analysis when no specific reference pose is supplied.
 * Strictly honest: Evaluates only what is visible, starts at 0 if key joints are missing.
 */
function evaluateAnatomicalPosture(
  detected: Landmark[],
  angles: JointAngleSet,
  classification: PoseClassification,
  framing: FramingGuidance,
  occludedLimbs: string[],
  priorFeedback: string[]
): PoseMatchResult {
  const feedback: string[] = [...priorFeedback];

  const ls = detected[LM.LEFT_SHOULDER];
  const rs = detected[LM.RIGHT_SHOULDER];
  const nose = detected[LM.NOSE];
  const le = detected[LM.LEFT_EAR];
  const re = detected[LM.RIGHT_EAR];

  // Must have shoulders and face visible to evaluate posture
  if (!isVisible(ls) || !isVisible(rs) || !isVisible(nose)) {
    return {
      score: 0,
      scoreConfidence: 0,
      isScoreAvailable: false,
      feedback: ["Step into camera view to evaluate posture"],
      isCompleteBody: false,
      classification,
      matchQuality: "poor",
      jointDifferences: {},
      framing,
      occludedLimbs,
    };
  }

  let earnedScore = 0;

  // 1. Shoulder level check (up to 35 pts)
  const shoulderDiff = Math.abs(ls.y - rs.y);
  if (shoulderDiff <= 0.05) {
    earnedScore += 35;
  } else {
    earnedScore += Math.max(0, 35 - Math.round((shoulderDiff - 0.05) * 400));
    if (ls.y > rs.y) feedback.push("Lower your left shoulder slightly");
    else feedback.push("Lower your right shoulder slightly");
  }

  // 2. Head alignment (up to 30 pts)
  if (isVisible(le) && isVisible(re)) {
    const earMidX = (le.x + re.x) / 2;
    const headTilt = Math.abs(nose.x - earMidX);
    if (headTilt <= 0.03) {
      earnedScore += 30;
    } else {
      earnedScore += Math.max(0, 30 - Math.round((headTilt - 0.03) * 500));
      feedback.push(nose.x < earMidX ? "Turn your face slightly right" : "Turn your face slightly left");
    }
  }

  // 3. Spine posture (up to 35 pts)
  if (angles.spineAngle !== null) {
    if (angles.spineAngle <= 10) {
      earnedScore += 35;
    } else {
      earnedScore += Math.max(0, 35 - (angles.spineAngle - 10) * 2.5);
      if (classification.type === "standing") {
        feedback.push("Straighten your posture and pull shoulders back");
      }
    }
  }

  if (feedback.length === 0) {
    feedback.push("Great posture! Relax your shoulders and hold steady");
  }

  const finalScore = Math.min(100, Math.max(0, Math.round(earnedScore)));
  const evalConfidence = Math.min(1, Math.max(0.5, ((ls.visibility ?? 1) + (rs.visibility ?? 1) + (nose.visibility ?? 1)) / 3));

  return {
    score: finalScore,
    scoreConfidence: Math.round(evalConfidence * 100) / 100,
    isScoreAvailable: true,
    feedback: feedback.slice(0, 3),
    isCompleteBody: true,
    classification,
    matchQuality: finalScore >= 80 ? "close" : finalScore >= 50 ? "moderate" : "poor",
    jointDifferences: {},
    framing,
    occludedLimbs,
  };
}
