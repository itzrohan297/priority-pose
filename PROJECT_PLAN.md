# Priority Pose — Project Plan

## Architecture

### Stack
- **Framework**: Next.js 16 (App Router), TypeScript strict mode
- **Styling**: Tailwind CSS 4, custom design tokens
- **UI Components**: Custom design system (shadcn/ui patterns with Radix UI primitives)
- **Animation**: Framer Motion
- **Icons**: Lucide React
- **Database**: Supabase PostgreSQL (with local seed fallback)
- **Auth**: Supabase Auth
- **Storage**: Supabase Storage
- **AI**: Google Gemini API (server-side, with local fallback)
- **Computer Vision**: MediaPipe Tasks Vision (Pose + Face Landmarker)
- **Canvas**: HTML5 Canvas for overlays and compositing
- **Validation**: Zod
- **Forms**: React Hook Form
- **Testing**: Vitest (unit), Playwright (browser)
- **Deployment**: Vercel

### Folder Structure
```
priority-pose/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/             # Auth group: login, register, forgot-password
│   │   ├── (main)/             # Main group: landing, explore, pose detail, etc.
│   │   ├── api/                # API routes
│   │   │   ├── ai/             # AI recommendation endpoints
│   │   │   ├── poses/          # Poses CRUD
│   │   │   └── auth/           # Auth callbacks
│   │   ├── globals.css
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/                 # Design system primitives
│   │   ├── layout/             # Navigation, footer, etc.
│   │   ├── poses/              # Pose-specific components
│   │   ├── camera/             # Camera studio components
│   │   ├── face-preview/       # Face preview studio
│   │   └── auth/               # Auth components
│   ├── lib/
│   │   ├── supabase/           # Supabase client/server
│   │   ├── ai/                 # AI provider abstraction
│   │   ├── camera/             # Camera & CV utilities
│   │   ├── poses/              # Pose data & filtering
│   │   └── utils.ts
│   ├── types/                  # TypeScript types
│   └── data/                   # Static seed data (fallback)
├── supabase/
│   ├── migrations/             # DB migrations
│   └── seed.sql                # Seed data
├── tests/
│   ├── unit/                   # Vitest unit tests
│   └── e2e/                    # Playwright tests
├── public/
│   └── poses/                  # SVG pose illustrations
├── PROJECT_PLAN.md
├── PROJECT_STATUS.md
├── AGENTS.md
├── README.md
└── .env.example
```

## Pages
1. `/` — Landing page
2. `/explore` — Pose library & search
3. `/ai-finder` — Natural language AI pose finder
4. `/poses/[slug]` — Pose detail
5. `/camera` — Live camera studio
6. `/face-preview` — Face preview studio
7. `/tutorials` — Video tutorials
8. `/dashboard` — User dashboard (protected)
9. `/auth/login` — Login
10. `/auth/register` — Register
11. `/auth/forgot-password` — Password recovery

## Implementation Order
1. Design system & tokens
2. Layout components (nav, footer)
3. Landing page
4. Static pose data & types
5. Explore page
6. Pose detail page
7. AI Finder page
8. Camera studio
9. Face preview studio
10. Tutorials page
11. Auth pages
12. Dashboard
13. API routes
14. Database integration
15. Tests
16. GitHub & deployment prep
