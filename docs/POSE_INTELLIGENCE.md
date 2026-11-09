# Priority Pose — Pose Intelligence & Reference Dataset Architecture

## 1. Executive Summary & Vision

Priority Pose provides real-time, deterministic camera pose guidance and computer vision pose matching. Under **Phase 7**, the system evolves from generic static skeleton vectors to a **data-driven, versioned, pose-specific reference intelligence architecture** covering all 30 poses in the catalogue.

Key tenets of this architecture:
- **Zero Hallucination & Deterministic Execution**: Live landmark matching and classification run in real time via trigonometric and vector math. No cloud LLMs are called during camera frame processing.
- **Honest Scoring**: No default high scores are awarded when joints are occluded, missing, or out of frame. Pose-specific required landmarks dictate score availability.
- **Biometric Ethics & Legal Compliance**: Strict image licensing validation prevents unauthorized scraping of social media. Reference landmarks derived from images require verifiable licenses (CC0, CC-BY, licensed commercial, or explicit model consent) and undergo manual human review.
- **Selfie Mirroring Alignment**: Anatomical landmarks adapt gracefully when users flip between rear camera and front selfie camera.

---

## 2. Versioned Reference Dataset Architecture

The reference dataset is formally typed and versioned (`1.0.0`) under `src/lib/intelligence/schema.ts` and implemented in `src/lib/intelligence/referenceDataset.ts`.

### 2.1 Pose Reference Record Schema

Each reference record (`PoseReferenceRecord`) includes:
- **Identifier**: `poseId` and `slug` uniquely mapped to the 30-pose catalogue.
- **Landmarks**: Complete 33-slot MediaPipe landmark array (`NormalizedLandmark[]`), with `{ x, y, z, visibility }`.
- **Required & Optional Joints**: Pose-specific required joints (e.g., knees and hips for sitting; shoulders, elbows, and wrists for arms crossed).
- **Body Orientation**: `front`, `side-left`, `side-right`, `three-quarter-left`, `three-quarter-right`, or `back`.
- **Camera Framing & Angle**:
  - Framing: `full-body`, `medium-shot`, `close-up`, `wide-shot`, `seated`.
  - Angle: `eye-level`, `low-angle`, `high-angle`, `birds-eye`, `dutch-angle`.
- **Provenance & Licensing**:
  - `synthetic-canonical`: Mathematically authored anatomical archetype (default for v1.0.0).
  - `extracted-image`: Landmarked from licensed photographic asset, awaiting review.
  - `reviewed-ground-truth`: Human-inspected and adjusted reference standard.
- **Quality & Confidence Metadata**:
  - `qualityScore`: Overall landmark detection quality (0–1).
  - `detectionConfidence`: Average visibility of critical landmarks.
  - `isAnatomicallyValidated`: Boolean flag confirming anatomical proportions and ranges.
  - `reviewedBy` & `reviewedAt`: Audit trail of human verification.

### 2.2 30-Pose Catalogue Coverage

All 30 poses in the catalogue are catalogued in `POSE_REFERENCE_DATASET` (version `1.0.0`), categorized across 6 categories:
1. **Classic Standing** (e.g., `confident-standing-hands-in-pockets`, `arms-crossed-standing`, `classic-contrapposto`, `hand-on-hip-editorial`, `leaning-against-wall`).
2. **Dynamic & Lifestyle** (e.g., `walking-towards-camera`, `mid-stride-candid`, `twirl-action-dress`, `jacket-drape-over-shoulder`, `staircase-sitting-candid`).
3. **Sitting & Relaxed** (e.g., `seated-cross-legged-relaxed`, `cafe-chair-side-angle`, `stool-perch-casual`, `floor-seated-lotus-inspired`, `executive-chair-portrait`).
4. **Editorial & High Fashion** (e.g., `three-quarter-turn-dramatic`, `profile-silhouette`, `head-tilt-gaze-away`, `s-curve-couture-pose`, `over-shoulder-editorial-look`).
5. **Couples & Pairs** (e.g., `promenade-hand-in-hand`, `whisper-in-the-ear`, `back-to-back-editorial`, `forehead-touch-intimate`, `arm-in-arm-candid-walk`).
6. **Cultural & Celebratory** (e.g., `namaste-greeting-pose`, `anarkali-flare-spin`, `festive-diyas-cupped-hands`, `kurta-dupatta-hold`, `raas-garba-posture`).

---

## 3. Real Image Landmark Extraction Workflow

Implemented in `src/lib/intelligence/extraction.ts`, the controlled extraction pipeline ingests real photographs and converts them into validated reference landmarks.

### 3.1 Provenance & Ethical Ingestion Gates
Before any photograph is processed for landmark extraction, `validateImageProvenance()` enforces strict ethical boundaries:
- **Social Media Prohibition**: Any source URL or attribution matching Instagram, TikTok, Pinterest, Facebook, X/Twitter, or Threads is immediately rejected.
- **Permitted Licenses**: Only `cc0`, `cc-by`, `licensed-commercial`, or `consented-model-release` are accepted.
- **Attribution & Rights Holder**: Must specify author/rights holder and license URL/reference.

### 3.2 Anatomical Sanity Validation
Extracted landmarks pass through `validateExtractedLandmarks()`:
- **33 Landmark Slots**: Must contain all standard MediaPipe landmarks (indices 0 to 32).
- **Coordinate Bounds**: Coordinates $(x, y)$ must reside in the normalized $[0.0, 1.0]$ bounding box.
- **Core Torso Integrity**: Left/right shoulders (indices 11, 12) and left/right hips (indices 23, 24) must have visibility $\ge 0.5$.
- **Average Core Visibility**: Must achieve an overall core visibility $\ge 0.65$.

### 3.3 Manual Review & Ground Truth Promotion
Extracted landmarks initially receive `extracted-image` provenance. The `reviewAndCorrectPoseReference()` workflow allows human reviewers to:
1. Adjust individual landmark coordinates $(x, y, z)$.
2. Flag anatomical validation (`isAnatomicallyValidated = true`).
3. Stamp the record with reviewer ID, notes, and timestamp.
4. Promote provenance to `reviewed-ground-truth`.

---

## 4. Enhanced Pose Matching Engine

Implemented in `src/lib/camera/poseMatcher.ts` and integrated via `src/hooks/useMediaPipe.ts` into `src/app/camera/page.tsx`.

### 4.1 Torso Normalization
To ensure camera distance and subject height do not distort pose evaluation:
1. **Reference Center**: Landmark coordinates are translated relative to the midpoint between left and right hips:
   $$\text{midHip} = \left(\frac{x_{23} + x_{24}}{2}, \frac{y_{23} + y_{24}}{2}\right)$$
2. **Scale Normalization**: Coordinates are normalized by torso length (distance from mid-shoulders to mid-hips):
   $$\text{torsoHeight} = \|\text{midShoulders} - \text{midHips}\|$$
   Normalized positions are invariant to scale and camera framing.

### 4.2 Joint Angle Calculations
Key anatomical joints are computed using 2D/3D vector inner products:
$$\theta = \arccos\left(\frac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\| \|\mathbf{v}\|}\right) \times \frac{180^\circ}{\pi}$$
The system tracks 8 primary joint angles:
- Left & Right Elbows (Shoulder $\to$ Elbow $\to$ Wrist)
- Left & Right Shoulders (Hip $\to$ Shoulder $\to$ Elbow)
- Left & Right Hips (Shoulder $\to$ Hip $\to$ Knee)
- Left & Right Knees (Hip $\to$ Knee $\to$ Ankle)

### 4.3 Selfie Mirroring Support
When users view themselves in selfie/front-camera mode, their video feed is mirrored horizontally. To compare mirrored user video against standard reference skeletons:
- `mirrorLandmarks()` inverts horizontal coordinates ($x \mapsto 1 - x$).
- Crucially, it swaps bilateral anatomical pairs (e.g., Left Shoulder $11 \leftrightarrow$ Right Shoulder $12$, Left Elbow $13 \leftrightarrow$ Right Elbow $14$, Left Wrist $15 \leftrightarrow$ Right Wrist $16$).
- This prevents a user raising their right arm in selfie mode from being misclassified as an error for a pose requiring a left arm raise.

### 4.4 Honest Scoring & Missing Landmark Handling
`comparePoseToReference()` guarantees transparent scoring:
- **Pose-Specific Requirements**: Checks that required landmarks for the active pose (e.g., knees for sitting, elbows/wrists for hand-on-hip) meet minimum visibility thresholds ($\ge 0.5$).
- **Zero Hallucination**: If required joints are missing or occluded, `isConfident` returns `false` and the score is zeroed or marked unavailable. Default high scores (e.g. 75 or 100) are strictly forbidden.
- **Confidence Weighting**: The final similarity score blends angle similarity ($60\%$) and torso-normalized position distance ($40\%$), weighted by joint visibility.

---

## 5. Deterministic Pose Classification

Implemented in `classifyPose()` under `src/lib/camera/poseMatcher.ts`.

### 5.1 Supported Posture Classes
- **`standing`**: Hip angles $\ge 150^\circ$, knee angles $\ge 155^\circ$, upright spine tilt $< 14^\circ$.
- **`sitting`**: Hip angles $< 135^\circ$, knee angles $< 140^\circ$.
- **`leaning`**: Spine tilt $\ge 14^\circ$ relative to the vertical axis.
- **`walking`**: Upright torso with dynamic foot/ankle separation ($> 1.25\times$ hip width).
- **`supported`**: Seated floor postures (e.g., lotus position with folded knees and ground support) or seated desk postures (torso tilt $8^\circ \le \theta < 14^\circ$ with forward forearm support).
- **`unknown`**: Postures failing category thresholds or with ambiguous biomechanics.

### 5.2 Insufficient Data Handling
If fewer than 4 of the 6 core torso/leg joints (shoulders, hips, knees) are visible with confidence $\ge 0.5$, `classifyPose` returns:
```typescript
{
  category: "unknown",
  confidence: 0,
  isInsufficientData: true
}
```
This ensures UI prompts guide the user to step into full view rather than providing inaccurate feedback.

---

## 6. Reference Search & Similarity Ranking

Implemented in `src/lib/intelligence/referenceSearch.ts`.

When a user strikes an unguided pose in Camera Studio or seeks catalogue recommendations matching their current posture, `searchSimilarReferencePoses()` performs geometric nearest-neighbour retrieval:
- Compares user joint angles against all 30 reference records in `POSE_REFERENCE_DATASET`.
- Computes mean angular difference across visible joints.
- Measures torso-normalized Euclidean distance across key landmarks.
- Computes an aggregate similarity score (0–100) with category alignment affinity.
- Attaches an explicit disclaimer (`isHeuristic: true`) noting heuristic comparison.

---

## 7. Automated Dataset Validation

Implemented in `src/lib/intelligence/validation.ts`.

The dataset integrity test suite (`validateReferenceDataset()`) automatically validates the entire reference dataset against 7 invariants:
1. **Pose Count**: Ensures all 30 catalogue poses are present.
2. **Unique Identifiers**: Zero duplicate `poseId` or `slug` entries.
3. **Landmark Slot Completeness**: Every record contains exactly 33 landmarks.
4. **Coordinate Bounds**: All coordinates $(x, y, z)$ are within valid numeric limits ($0 \le x, y \le 1$).
5. **Visibility Integrity**: All visibility values reside in $[0, 1]$.
6. **Required Landmarks**: Every record defines non-empty required landmarks containing valid indices ($0 \le \text{idx} \le 32$).
7. **Orientation & Metadata**: Every record has valid orientation, framing, angle, and licensed provenance metadata.

---

## 8. Verification & Test Coverage

The pose intelligence subsystem is verified by comprehensive unit tests in `tests/unit/intelligence.test.ts` (31 tests) and `tests/unit/camera.test.ts` (19 tests).

All test suites pass across the entire workspace:
```bash
✓ tests/unit/festivals.test.ts (24 tests)
✓ tests/unit/poses.test.ts (19 tests)
✓ tests/unit/poseCatalogue.test.ts (27 tests)
✓ tests/unit/utils.test.ts (19 tests)
✓ tests/unit/camera.test.ts (19 tests)
✓ tests/unit/intelligence.test.ts (31 tests)
✓ tests/unit/ai.test.ts (22 tests)

Test Files  7 passed (7)
Tests       161 passed (161)
```

Build verification:
```bash
✓ Compiled successfully in 8.0s
✓ Running TypeScript check passed
✓ Generated static routes (78/78)
```

---

## 9. Current Limitations & Future Work

1. **MediaPipe 2D Projection Ambiguity**: MediaPipe landmark detection relies on monocular RGB images. Depth coordinate ($z$) is estimated relative to the hip midpoint and has higher variance than $(x, y)$. Future work will integrate depth sensors on supported devices.
2. **Synthetic vs. Real Ground Truth**: Currently, all 30 poses in `v1.0.0` use `synthetic-canonical` archetypes. Future iterations will capture real photographic model sessions, extract landmarks via `extractPoseReferenceFromLandmarks`, complete human review via `reviewAndCorrectPoseReference`, and graduate records to `reviewed-ground-truth`.
3. **Severe Occlusion**: When more than 50% of the body is occluded (e.g. tight close-ups or extreme low-light environments), the system flags insufficient data and disables scoring.
