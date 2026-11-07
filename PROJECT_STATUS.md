# Priority Pose — Project Status (Final)

## ✅ Build & Tests
```
Tests:      53/53 passing
TypeScript: 0 errors
Build:      ✅ 78/78 pages generated (next build --webpack)
ESLint:     0 errors (pre-existing warnings only)
```

## ✅ Vercel Deployment
- **Production URL:** https://priority-pose.vercel.app
- **Inspect URL:** https://vercel.com/rohan-p-projects/priority-pose
- **Account:** itzrohan297
- **Status:** ✅ Live and verified — homepage HTML confirmed responding
- **Pages deployed:** 78 (static + SSG + dynamic API route)

## ⚠️ GitHub
- Git repository initialized: `C:/Users/pande/.bob/playground/priority-pose`
- Initial commit: `c69b188` (52 files, 22,725 insertions)
- **GitHub CLI (gh) is NOT installed** — repository cannot be pushed to GitHub.com without it.
- **Manual steps to push:**
  1. Install GitHub CLI: https://cli.github.com/
  2. Run: `gh auth login`
  3. From the project directory run:
     `gh repo create priority-pose --private --source=. --remote=origin --push`
  OR:
  1. Create a private repository at https://github.com/new (name: `priority-pose`)
  2. Run: `git remote add origin https://github.com/itzrohan297/priority-pose.git`
  3. Run: `git push -u origin master`

## Credentials Required

### Supabase (Free tier — https://supabase.com/dashboard)
1. Create new project named `priority-pose`
2. Select **Free plan**
3. Go to: Project Settings → API
4. Copy **Project URL** and **anon/public key**
5. Open `.env.local`: `notepad .env.local`
6. Add:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```
7. In Vercel dashboard → Project → Settings → Environment Variables → add same variables

### Gemini AI (Free tier — https://aistudio.google.com/app/apikey)
```
GEMINI_API_KEY=your-gemini-api-key
```
Add to `.env.local` locally and to Vercel environment variables.

### Backup AI Providers (All optional, all free tiers)
```
GROQ_API_KEY=         # https://console.groq.com/keys
OPENROUTER_API_KEY=   # https://openrouter.ai/settings/keys
CEREBRAS_API_KEY=     # https://cloud.cerebras.ai/
TOGETHER_API_KEY=     # https://api.together.ai/settings/api-keys
```

### Production App URL
```
NEXT_PUBLIC_APP_URL=https://priority-pose.vercel.app
```

### After adding credentials:
Run Supabase migrations in order:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_festivals.sql`
(Paste each into Supabase SQL Editor and execute)

## Features Implemented

### Core Platform
- [x] Design system (globals.css, typography, color tokens)
- [x] TypeScript types (Pose + Festival type systems)
- [x] 30+ pose records with full metadata + SVG illustrations
- [x] Navigation (sticky, mobile-responsive, Festivals link)
- [x] Footer ("use client" directive fixed for Next.js 16)
- [x] Landing page with hero, search, trending, occasions
- [x] Explore page (search, filters, useMemo pagination)
- [x] AI Finder (Gemini → Groq → OpenRouter → local fallback chain)
- [x] Pose Detail pages (SSG, 30 poses)
- [x] Tutorials page (server component, no client handlers)
- [x] Auth pages (Login, Register, Forgot Password)
- [x] Dashboard (tabs: overview, saved, history, preferences, privacy)
- [x] Face Preview Studio (consent, canvas compositing)

### Camera Studio (REAL MediaPipe)
- [x] `useMediaPipe.ts` hook with real PoseLandmarker in VIDEO mode
- [x] GPU delegate with CPU fallback
- [x] `drawSkeleton()` — draws real detected skeleton on canvas overlay
- [x] `computePoseScore()` — real joint-angle and position analysis
- [x] `angleBetween()` — joint angle utility
- [x] Real shoulder level, head tilt, elbow angle, hip level analysis
- [x] Real "Body detected ✓" / "No body detected" status
- [x] Real-time score (0–100) based on actual landmarks
- [x] Actual guidance: "Lower your left shoulder", "Turn face right", etc.
- [x] Loading state while model downloads
- [x] Error handling for permission denied, no camera, model failure
- [x] Removed all random feedback — ZERO simulated data

### Festival Pose Studio (NEW)
- [x] 30 festivals (19 Indian + 11 international)
- [x] `/festivals` — browse with search/region/category/month filters
- [x] `/festivals/[slug]` — detail page (SSG) with poses, outfits, tips
- [x] `/festivals/calendar` — calendar view by month with variable date disclaimer
- [x] Outfit guide per gender (traditional + modern + colours + notes)
- [x] Photography tips, lighting, camera angles, backgrounds, accessories
- [x] Festival-specific poses (male/female/unisex/couple/group)
- [x] AI Finder → festival banner integration
- [x] Variable date disclaimer (lunar/religious calendar events)
- [x] Cultural respect: no stereotypes, regional variations acknowledged

### AI (Multi-Provider Chain)
- [x] Gemini (primary) → Groq (llama3-8b-8192) → OpenRouter (mistral-7b:free) → local
- [x] Each provider timeout 10–15s with graceful fallback on 429/503
- [x] Shared prompt builder + parsePoseResponse (handles markdown fences)
- [x] Festival query detection → festivalSuggestion in response
- [x] Rate limiting (10 req/min per IP)
- [x] Input validation (max 500 chars)
- [x] Server-side only — no API keys in client

### Database
- [x] `001_initial_schema.sql` — profiles, poses, categories, saved, search history, auth
- [x] `002_festivals.sql` — festivals, festival_outfits, festival_poses, festival_collections, festival_dates, all with RLS

## File Structure
```
src/
├── app/
│   ├── page.tsx                    ✅ Landing
│   ├── explore/page.tsx            ✅ Pose library
│   ├── ai-finder/page.tsx          ✅ AI search + festival banner
│   ├── camera/page.tsx             ✅ Real MediaPipe camera
│   ├── face-preview/page.tsx       ✅ Canvas compositing
│   ├── festivals/page.tsx          ✅ Festival Studio
│   ├── festivals/[slug]/page.tsx   ✅ Festival detail (SSG)
│   ├── festivals/calendar/page.tsx ✅ Festival calendar
│   ├── tutorials/page.tsx          ✅ Tutorials (server component)
│   ├── dashboard/page.tsx          ✅ User dashboard
│   ├── poses/[slug]/page.tsx       ✅ Pose detail (SSG)
│   ├── auth/                       ✅ Login, Register, Recovery
│   └── api/ai/recommend/route.ts   ✅ Multi-provider AI chain
├── components/
│   ├── layout/Navigation.tsx       ✅
│   ├── layout/Footer.tsx           ✅ (use client added)
│   ├── poses/PoseCard.tsx          ✅
│   ├── poses/PoseDetailClient.tsx  ✅
│   └── festivals/FestivalDetailClient.tsx ✅
├── data/
│   ├── poses.ts                    ✅ 30+ poses
│   └── festivals.ts                ✅ 30 festivals
├── hooks/
│   └── useMediaPipe.ts             ✅ Real MediaPipe hook
├── lib/supabase/                   ✅ Client + server
└── types/index.ts                  ✅ All types

supabase/migrations/
├── 001_initial_schema.sql          ✅
└── 002_festivals.sql               ✅

tests/unit/
├── poses.test.ts                   ✅ 17 tests
├── utils.test.ts                   ✅ 14 tests
└── festivals.test.ts               ✅ 22 tests
```

## Zero-Budget Status
All implemented features run on free tiers:
- Vercel Hobby: ✅ (non-commercial use)
- Supabase Free: pending credentials
- Gemini Free: pending credentials
- Groq Free: optional backup
- OpenRouter Free models: optional backup
- MediaPipe: ✅ free CDN model
- GitHub: pending GitHub CLI install
