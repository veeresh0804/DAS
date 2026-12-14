# DAS — DSA Tracker
A Next.js web application for tracking LeetCode problem-solving progress with curriculum-based learning paths, topic tracking, and data visualization.

## Features

- **Topic Selection** - Mark learned/unlearned topics across 36 DSA categories
- **Curriculum View** - Browse 4,114 problems organized by topic with prerequisite tracking
- **Dashboard** - Personalized recommendations, progress stats, and streak tracking
- **Bookmarks** - Save and manage problems for later review
- **Admin Panel** - Manage problems, users, and application settings

### Practice features (November 23, 2026)

- `/practice`: up to five daily recommendations, with due recall first, difficulty matched to experience, and weekly problem/topic targets. The week starts on Monday in your browser’s time zone. Distinct topics newly marked learned count from when tracking was enabled; existing topics are not retroactively counted.
- `/notebook`: searchable per-problem notes for approach, failed assumptions, edge cases, takeaways, and confidence. Recent notes show the latest 30; search reopens older entries. Problem links support `?problem=two-sum`.
- `/revision`: problem recall alongside the existing Java revision system. Solves schedule a first review after one day. Normal recall progresses through 3, 7 and 14-day intervals; weak recall resets to one day and confidence 5 advances faster.
- Locked curriculum problems list missing prerequisites with links that focus the matching topic card. Unlocked problems link to their notebook entry.
- `/interview/coding`: topic/difficulty filters, a persisted countdown, and saved hints, confidence, outcome, and reflection. One active session per user; self-assessments do not automatically mark solves or verification.

Migration `004_practice_features.sql` adds private practice tables, solve-to-review scheduling, and learned-topic event tracking. New tables are accessed through authenticated server handlers and are not exposed through the Data API. No new npm packages were added; authentication, streak calculations, admin behavior, bookmarks, reports, and theme tokens were preserved.

The migration was tested on `practice-features-20261123` before production. Regression tests cover queue selection, recall intervals, and time-zone/week boundaries. `scripts/verify-practice.mjs` checks live persistence, isolation, validation, goal tracking, and concurrent recall completion using recorded disposable users. Use the feature branch environment, or explicitly pass `--production` for disposable production smoke tests; remove those fixtures afterward with `node scripts/cleanup-neon-tests.mjs`.

Verification completed on November 23: 18 regression tests, 11 live practice checks and all 16 existing backend checks passed. Typecheck and production build passed. Lint has zero errors and nine pre-existing warnings. Browser checks covered saved goals, solve-to-review scheduling, notes and deep links, recall completion, interview timer reload/history, prerequisite focus, and the notebook layout at mobile width. Test accounts were removed. The temporary test branch expires November 30; the app remains configured for production. No public hosting deployment was performed.

## Tech Stack

- **Framework**: Next.js 16 (React 19)
- **Database and authentication**: Neon Postgres, Managed Better Auth, and Data API
- **Styling**: Tailwind CSS 4
- **Language**: TypeScript

## Getting Started

### Prerequisites

- Node.js 22.18+
- Neon project with Auth and Data API enabled (see [migration and operations](NEON-MIGRATION.md))

### Installation

```bash
git clone <repo-url>
cd das-tracker
npm install
```

### Environment Variables

The authenticated Neon CLI preserves existing settings when pulling branch credentials:

```
neon env pull --file .env
```

### Development

```bash
npm run dev        # Start dev server on http://localhost:3000
npm run build      # Production build
npm run start      # Start production server
```

### Database Setup

Set the app settings from `.env.example` in `.env.local`, including the public Data API URL and a random cookie secret. Never expose database credentials as public variables.

1. Apply versioned Neon migrations: `npm run db:migrate`
2. Seed the catalog: `npm run seed`
3. Refresh the Data API schema: `neon data-api refresh-schema`

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | TypeScript type checking |
| `npm run seed` | Seed database with problems |
| `npm test` | Run Node regression tests |
| `npm run backend:verify -- http://localhost:3000` | Run live Neon isolation and persistence checks |

## Project Structure

```
src/
├── app/              # Next.js App Router pages
│   ├── curriculum/   # Problem listing & sorted views
│   ├── dashboard/    # Main dashboard
│   ├── my-topics/    # Topic selection
│   ├── profile/      # User profile
│   └── api/          # API routes
├── components/       # React components
│   ├── dashboard/    # Dashboard widgets
│   ├── layout/       # Sidebar, navigation
│   └── ui/           # Shared UI components
├── lib/              # Utilities & database functions
│   ├── db/           # Database operations
│   ├── neon/         # Auth, clients, and server-only SQL
│   └── curriculum/   # Problem data & sorting
└── scripts/          # DB setup & seed scripts
```

## Core Pages

| Page | Route | Description |
|------|-------|-------------|
| Dashboard | `/dashboard` | Overview, recommendations, progress |
| My Topics | `/my-topics` | Select learned DSA topics |
| Sorted Problems | `/curriculum/sorted` | Problems by topic with prerequisites |
| Bookmarks | `/bookmarks` | Saved problems |
| Profile | `/profile` | User stats and settings |

## Database Schema

Key tables in Neon:

- **profiles** - User profiles with learned topics
- **user_progress** - Problem solve status per user
- **leetcode_problems** - Problem catalog with topics and difficulty
- **bookmarks** - Saved problem references

## License

Private - Internal use only
