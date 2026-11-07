# Priority Pose — Project Status (Verified Production Baseline)

**Date of Verification**: 2026-11-07  
**Branch**: `main`  
**Latest Confirmed Commit**: `e29f7e8` (`feat: complete Camera Studio reference matching, multi-provider AI, and pose intelligence`)  
**Remote**: `https://github.com/itzrohan297/priority-pose.git`  
**Total Unit Tests**: **93 / 93 PASSING** (6 test suites)  
**Budget Consumed**: ₹0 / All free tiers and deterministic local engines active.

---

## 1. Verified Diagnostics & Test Results

```
Test Suites:   6 passed (6)
Total Tests:   93 passed (93)
  ✓ tests/unit/camera.test.ts        (19 tests) — MediaPipe angles, normalization, reference matching, classification
  ✓ tests/unit/ai.test.ts            (14 tests) — Multi-provider chain, fallbacks, backoff with jitter, health tracking
  ✓ tests/unit/intelligence.test.ts  (7 tests)  — Pose dataset schema, PCK & MAE metrics, train/val split
  ✓ tests/unit/festivals.test.ts     (22 tests) — 30 festivals, regional filters, outfit guides, photography tips
  ✓ tests/unit/poses.test.ts         (17 tests) — 30 poses catalogue, search, filters, tags
  ✓ tests/unit/utils.test.ts         (14 tests) — Design system & class merging utilities

TypeScript:    0 errors (validated during Next.js webpack build)
Production:    78/78 static/SSG/dynamic pages successfully generated via `next build --webpack`
```

---

## 2. Phase 5 — Camera Studio Implementation Status

- **Real MediaPipe PoseLandmarker**: Uses `@mediapipe/tasks-vision` in `VIDEO` mode with GPU/CPU fallback and zero simulated feedback.
- **Reference Landmark Templates** (`src/data/referencePoses.ts`): Canonical 33-point BlazePose landmark vectors for:
  - Confident standing (hands near pockets)
  - Arms crossed standing
  - Hand on hip (fashion/power stance)
  - Relaxed seated pose (cafe/chair with flexed knees and hips)
  - Dynamic walking/stride (asymmetric stride and knee angles)
  - Casual wall lean (torso angled against wall)
- **Scale- & Position-Invariant Landmark Normalization**: Centered at torso center (hip/shoulder midpoint) and scaled by torso height (`normalizeLandmarks`).
- **Planar Joint Angle Computation**: Calculates exact 0°–180° planar angles at elbows, shoulders, hips, knees, spine vertical deviation, and shoulder horizontal tilt (`extractJointAngles`).
- **Pose Classification Engine** (`classifyPose`): Deterministically categorizes body poses into:
  - `standing`: Hips and knees extended (>145°), upright spine.
  - `sitting`: Hips and knees flexed (<135°), torso upright.
  - `leaning`: Spine tilted by >=10° from vertical.
  - `walking` / `dynamic`: Asymmetric knee/hip angles (>20°) or stride separation (>0.25).
- **Target Reference Matching & Scoring** (`comparePoseToReference`):
  - 65% weighted joint-angle alignment + 35% normalized landmark spatial distance.
  - Honest body completeness check: returns 0% with clear guidance ("Step back so your full body is visible") if key torso/facial points are occluded.
  - Targeted feedback: "Bend your left elbow more", "Lower your left shoulder slightly", "Adjust your knee bend to match the pose silhouette".
- **Silhouette Ghost Guide Overlay** (`drawReferenceGhost`): Visualizes translucent reference skeleton overlay on canvas so users can align themselves directly to the pose.

---

## 3. Phase 6 — Multi-Provider AI Architecture

- **Modular Architecture** (`src/lib/ai/`):
  - `provider.ts`: Multi-provider orchestrator with configurable priority and automatic failover.
  - `localEngine.ts`: Deterministic, zero-cost keyword and metadata recommendation engine.
  - `types.ts`: Provider interfaces, config definitions, and health registry.
- **Supported Providers**:
  1. Google Gemini 1.5 Flash (`gemini`)
  2. Groq `llama3-8b-8192` (`groq`)
  3. OpenRouter `mistralai/mistral-7b-instruct:free` (`openrouter`)
  4. Cerebras `llama3.1-8b` (`cerebras`)
  5. Together AI `meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo` (`together`)
  6. Local Deterministic Engine (`local` — permanent fallback)
- **Resilience Features**:
  - Configurable priority via `AI_PRIMARY_PROVIDER` (defaults to `gemini`).
  - Configurable fallback via `AI_FALLBACK_ENABLED` (defaults to `true`).
  - Exponential backoff with random jitter (`calculateBackoff`).
  - Rate limit (429) & server error (502/503) failover to next available provider.
  - Authentication error handling: 401/403 marks provider unhealthy without infinite retries.
  - Provider health tracking singleton (`getProviderHealth`, `recordSuccess`, `recordFailure`).
  - Safe usage logging without exposing API credentials.

---

## 4. Phase 7 — Priority Pose Intelligence

- **Pose Dataset Schema** (`src/lib/intelligence/schema.ts`):
  - Standardized 33-landmark structure, normalized coordinates, joint angle annotations, difficulty, gender, and licensing attributes (`synthetic-canonical`, `consented-user`, `open-source-cc0`).
- **Benchmark Dataset** (`src/lib/intelligence/dataset.ts`):
  - Canonical benchmark dataset with balanced representation of standing, sitting, leaning, and dynamic poses.
  - Training and validation split utilities (`splitDataset`).
- **Evaluation Metrics** (`src/lib/intelligence/evaluation.ts`):
  - Percentage of Correct Keypoints (`calculatePCK` @ 0.2 torso height threshold).
  - Mean Angular Error in degrees (`calculateMeanAngularError`).
  - Classification Confusion Matrix with Precision, Recall, and F1-score (`evaluateClassifier`).

---

## 5. Security & Credentials Matrix

- **Zero Tracked Secrets**: `.gitignore` strictly excludes `.env*`, `.env.local`, `.vercel`, and `*.tsbuildinfo`.
- **API Key Fallback**: The app operates with 100% functionality offline using static catalogues and deterministic engines when keys are absent.

---

## 6. Vercel & GitHub Status

- **GitHub Repository**: `https://github.com/itzrohan297/priority-pose` (`main`)
- **Vercel Project**: `priority-pose` (`prj_DfhtjbFkPxzH4XiH0oADuieiNuMb`)
- **Current Live Production URL**: `https://priority-pose-fm5d056nc-rohan-p-projects.vercel.app` (Status: `● Ready`, deployed automatically from `main` commit `e29f7e8`)
- **Previous Live Deployment**: `https://priority-pose-q0sc9fmmz-rohan-p-projects.vercel.app` (Status: `● Ready`)
- **Next Commit Author**: Set to authorized account (`itzrohan297 <itzrohan297@users.noreply.github.com>`) to resolve previous author authorization blocks.
