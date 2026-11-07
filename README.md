# Priority Pose

**AI-Powered Photography & Pose Guidance Platform**

A premium web application that helps anyone — from beginners to professional models — discover, learn, and recreate photography poses with real-time camera guidance, AI recommendations, and step-by-step instructions.

---

## Features

- **AI Pose Finder** — Natural language search powered by Google Gemini. Describe your outfit, occasion, and style to get personalized pose recommendations.
- **Pose Library** — 30+ curated poses across 35+ categories with filters for gender, difficulty, outfit, occasion, and camera angle.
- **Live Camera Studio** — Real-time skeletal overlay, pose matching score, instant alignment feedback, countdown timer, and photo capture.
- **Face Preview Studio** — Client-side face preview compositing on reference poses. Privacy-first: no face data uploaded.
- **Pose Detail Pages** — Full body instructions, step-by-step guide, common mistakes, photographer notes, lighting and background recommendations.
- **Video Tutorials** — Photography technique guides, pose recreation tutorials, and camera skill lessons.
- **User Dashboard** — Saved poses, activity history, outfit preferences, privacy settings.
- **Authentication** — Email sign-up, login, password recovery via Supabase Auth.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS 4 |
| Animations | Framer Motion |
| Icons | Lucide React |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| AI | Google Gemini API |
| Camera/CV | MediaDevices API + Canvas |
| Validation | Zod |
| Forms | React Hook Form |
| Unit Testing | Vitest |
| E2E Testing | Playwright |
| Deployment | Vercel |

---

## Getting Started

### Prerequisites
- Node.js 18+
- npm 8+

### Installation

```bash
git clone https://github.com/yourusername/priority-pose.git
cd priority-pose
npm install
```

### Environment Variables

Copy `.env.example` to `.env.local` and configure:

```bash
cp .env.example .env.local
```

Required variables:
```
NEXT_PUBLIC_SUPABASE_URL=     # From Supabase dashboard → Settings → API
NEXT_PUBLIC_SUPABASE_ANON_KEY= # From Supabase dashboard → Settings → API
GEMINI_API_KEY=               # From https://aistudio.google.com/app/apikey
```

> **Note:** The app works without Supabase (static data) and without Gemini (local search fallback).

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── (auth)/             # Login, register, forgot-password
│   ├── api/                # API routes (AI recommendations)
│   ├── camera/             # Live Camera Studio
│   ├── explore/            # Pose library & search
│   ├── face-preview/       # Face Preview Studio
│   ├── poses/[slug]/       # Individual pose details
│   ├── tutorials/          # Video tutorials
│   └── dashboard/          # User dashboard
├── components/
│   ├── layout/             # Navigation, footer
│   └── poses/              # PoseCard, PoseDetailClient
├── data/
│   └── poses.ts            # 30+ static seed poses
├── lib/
│   ├── supabase/           # Supabase client/server
│   └── utils.ts            # Utilities
└── types/                  # TypeScript interfaces
supabase/
└── migrations/             # SQL schema migrations
tests/
├── unit/                   # Vitest tests
└── e2e/                    # Playwright tests
```

---

## Database Setup (Supabase)

1. Create a project at [supabase.com](https://supabase.com)
2. Run the migration in **SQL Editor**:
   ```sql
   -- Copy contents of supabase/migrations/001_initial_schema.sql
   ```
3. Add your Supabase URL and anon key to `.env.local`

---

## Testing

```bash
# Unit tests
npm test

# Unit tests (watch mode)
npm run test:watch

# TypeScript check
npm run typecheck

# Lint
npm run lint
```

---

## Deployment (Vercel)

1. Push to GitHub
2. Import project on [vercel.com](https://vercel.com)
3. Add environment variables in Vercel dashboard
4. Deploy

```bash
# Or via Vercel CLI
vercel --prod
```

---

## AI Fallback

The AI Pose Finder works without a Gemini API key using local keyword-based search. When `GEMINI_API_KEY` is missing, the app:
- Uses keyword extraction and local filtering
- Clearly labels results as "Local recommendations"
- Never pretends AI is available

---

## Privacy

- Camera data never leaves the device
- Face images in Face Preview Studio are processed client-side only
- No face data uploaded without explicit consent
- No facial identity recognition
- Session data cleared on page exit

---

## License

Private repository. All rights reserved.
