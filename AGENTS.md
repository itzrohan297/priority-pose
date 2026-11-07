# AGENTS.md — Priority Pose

This file provides persistent context and instructions for AI coding agents working on this project.

## Project Overview
Priority Pose is an AI-powered photography and pose guidance platform built with Next.js 16, TypeScript, Tailwind CSS 4, Supabase, and Google Gemini API.

## Key Architecture Decisions
- **App Router only** — No Pages Router. All routes are under `src/app/`.
- **Server Components by default** — Use `"use client"` only when needed (interactivity, hooks, browser APIs).
- **Supabase client separation**: `src/lib/supabase/client.ts` for browser, `src/lib/supabase/server.ts` for server components/actions.
- **AI abstraction**: All AI calls go through `src/lib/ai/provider.ts`. Never call Gemini directly from components.
- **Pose data fallback**: `src/data/poses.ts` contains the static seed catalogue. This is the source of truth when Supabase is unavailable.
- **No secrets in components**: All API keys are server-only via `NEXT_PUBLIC_` prefix for public keys only.

## Environment Variables
See `.env.example` for all required variables. Never commit `.env.local`.

## Design System
- Design tokens in `src/app/globals.css` (CSS custom properties)
- Component variants via `class-variance-authority` (CVA)
- Utility: `cn()` from `src/lib/utils.ts`
- Font: Inter (sans) + Playfair Display (serif/editorial)
- Colors: dark surfaces, warm cream accents, restrained gold/amber for highlights

## Camera/CV
- MediaPipe loaded via CDN in browser only (dynamic import pattern)
- Camera hook: `src/lib/camera/useCamera.ts`
- Pose matching: `src/lib/camera/poseMatcher.ts`

## Database Schema
Tables: profiles, poses, pose_categories, saved_poses, search_history, user_preferences, photo_sessions
All tables have RLS policies. See `supabase/migrations/`.

## Testing
- Unit: `vitest` — run `npm test`
- E2E: `playwright` — run `npm run test:e2e`
- TypeScript: `npm run typecheck`
- Lint: `npm run lint`

## Common Commands
```bash
npm run dev         # Start dev server
npm run build       # Production build
npm run typecheck   # TypeScript check
npm run lint        # ESLint
npm test            # Vitest unit tests
npm run test:e2e    # Playwright E2E tests
```

## Do Not
- Do not use Pages Router
- Do not call Gemini API from client components
- Do not upload face images to Supabase Storage without explicit user consent
- Do not commit .env.local or any file with real credentials
- Do not use `any` TypeScript type
- Do not suppress TypeScript or ESLint errors
