# DSA Tracker — SRCS · Knowledge Transfer Document

## 1. Project Overview

**Product:** DSA Tracker — SRCS  
**Description:** A 45-day Java + DSA learning tracker with LeetCode problem bank, progress analytics, streak tracking, heatmaps, and admin oversight.  
**Tech Stack:** Next.js 16.2.9 (App Router) + React 19 + TypeScript 5 + Supabase (PostgreSQL + Auth) + Tailwind CSS v4 + localStorage fallback  
**Styling:** WebToon Wizard comic theme (Comic Neue + Fredoka One fonts, red/black palette, hard drop shadows, comic borders)  
**Deployment:** Vercel (live at: https://dsa-tracker-xi-dun.vercel.app)  
**Design Reference:** https://bj0z9wea7pqz.trickle.host/ (comic-style builder)  
**Package Manager:** npm  
**Port:** 3000  

---

## 2. Quick Start

```bash
git clone <repo>
cd das-tracker
npm install
npm run dev    # starts on http://localhost:3000
```

**Build:** `npm run build` (uses `--webpack` flag)  
**Lint:** `npm run lint`  
**Seed data:** `npm run seed` (runs `scripts/seed-rest.mjs`)  
**DB setup:** Run `scripts/setup.sql` in Supabase Dashboard SQL Editor  

### Required Environment Variables (`.env.local`)

```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

If Supabase is not configured (default URL contains `your-project`), the app falls back to **localStorage-only mode** — all data is stored in `localStorage` under keys `das_progress_<userId>`, `das_bookmarks_<userId>`, `das_settings_<userId>`, `das_profile_<userId>`.

---

## 3. Project Structure

```
das-tracker/
├── src/
│   ├── app/                      # Next.js App Router pages
│   │   ├── layout.tsx            # Root layout (server component)
│   │   ├── globals.css           # Design tokens + comic styles
│   │   ├── loading.tsx           # Loading state
│   │   ├── error.tsx             # Error boundary ('use client')
│   │   ├── not-found.tsx         # 404 page
│   │   ├── page.tsx              # Landing / hero page ('use client')
│   │   ├── login/page.tsx
│   │   ├── signup/page.tsx
│   │   ├── logout/page.tsx
│   │   ├── profile/page.tsx
│   │   ├── settings/page.tsx
│   │   ├── dashboard/
│   │   │   ├── page.tsx          # Main dashboard
│   │   │   ├── heatmap/page.tsx  # Progress heatmap
│   │   │   └── weak/page.tsx     # Weak topics
│   │   ├── daily/page.tsx        # Daily plan (Day N)
│   │   ├── curriculum/
│   │   │   ├── page.tsx          # 45-Day overview
│   │   │   ├── [dayNumber]/page.tsx  # Day detail
│   │   │   ├── problems/page.tsx # Problem bank (642 problems)
│   │   │   ├── topics/page.tsx   # Topics grid
│   │   │   ├── topics/[slug]/page.tsx  # Topic detail
│   │   │   └── bookmarks/page.tsx
│   │   ├── digest/page.tsx       # Weekly reports
│   │   ├── admin/
│   │   │   ├── page.tsx          # Student list
│   │   │   └── analytics/page.tsx  # Group analytics
│   │   └── api/
│   │       ├── progress/route.ts  # CRUD user progress
│   │       ├── verify/route.ts    # LeetCode URL verification
│   │       └── admin/
│   │           ├── students/route.ts
│   │           └── stats/route.ts
│   ├── components/
│   │   ├── layout/               # AppLayout, Sidebar, Navbar, MobileNav
│   │   ├── ui/                   # Button, Card, Badge, Input, Spinner, Toast, etc.
│   │   ├── dashboard/            # 13 dashboard sub-components
│   │   ├── curriculum/           # DayCard, ProblemRow
│   │   ├── digest/               # DigestCard
│   │   ├── admin/                # StudentOverview, TopicHeatmap
│   │   └── auth/                 # AuthGuard, LoginForm, SignUpForm
│   └── lib/
│       ├── hooks/                # useAuth, useDebounce
│       ├── supabase/             # client, server, admin, middleware
│       ├── db/                   # schema.sql, index.ts (DB abstraction)
│       ├── curriculum/           # 5 files (curriculum data, problems, problemSheet)
│       ├── mock/                 # userData.ts (mock students/progress)
│       └── utils/                # cn, dates, streak, analytics
├── scripts/                      # setup.sql, seed.mjs, seed-rest.mjs, migrate.mjs
├── supabase/migrations/          # SQL migrations
└── postcss.config.mjs            # @tailwindcss/postcss
```

**No route groups, no nested layouts** — single root layout in `src/app/layout.tsx`.

---

## 4. Tech Stack Decisions

### 4.1 Framework: Next.js 16 App Router
- **All page components are `'use client'`** except `layout.tsx`, `loading.tsx`, and `not-found.tsx`
- The `error.tsx` must be `'use client'`
- Build command uses `--webpack` flag (Turbopack not used)

### 4.2 Styling: CSS Custom Properties + Inline Styles
- **No Tailwind utility classes used** in JSX — Tailwind v4 is installed only for PostCSS processing
- All styling via inline `style={{ }}` objects referencing CSS custom properties
- Design tokens defined in `src/app/globals.css` under `:root`
- CSS classes defined for reusable patterns: `.comic-card`, `.comic-btn`, `.comic-badge`, `.comic-progress`, `.speech-bubble`
- Token naming convention: `--color-surface-*`, `--color-text-*`, `--color-border-*`, `--space-*`, `--font-*`, `--radius-*`, `--shadow-*`, `--motion-*`

### 4.3 Current Theme: WebToon Wizard (Comic Style)
- **Primary:** `#ff3b30` (red) — accent panels, badges, active nav, CTAs
- **Panel:** `#1a1a1a` — cards, sidebar, topbar
- **Base:** `#000000` — page background
- **Text on dark:** `#ffffff` (secondary), `#d1d5db` (tertiary)
- **Text on red:** `#1d1d1f` (primary)
- **Borders:** `2px solid #000000` (comic hard border)
- **Shadows:** `6px 6px 0px 0px #000` (hard drop shadow, no blur)
- **Fonts:** `'Comic Neue', cursive` (body) + `'Fredoka One', cursive` (headings)
- **Halftone dot texture** on body background (`radial-gradient` pattern)

### 4.4 Auth: Supabase SSR
- `@supabase/ssr` for server/client session management
- `createBrowserClient` in `src/lib/supabase/client.ts`
- `createServerClient` in `src/lib/supabase/server.ts`
- `supabaseAdmin` in `src/lib/supabase/admin.ts` (service role — for admin operations)
- `useAuth()` context hook provides: `user`, `profile`, `loading`, `signInWithGithub`, `signInWithEmail`, `signUp`, `signOut`, `refreshProfile`
- Auth callback at `/auth/callback` (OAuth code exchange)

### 4.5 Data Layer: Dual-Mode (Supabase + localStorage)
- `src/lib/db/index.ts` acts as a DB abstraction layer
- `src/lib/storage.ts` provides localStorage fallback when Supabase not configured
- Storage keys prefixed with `das_` (`das_progress_`, `das_bookmarks_`, `das_settings_`, `das_profile_`)
- All data functions check `isConfigured()` first, then route to either Supabase or localStorage

### 4.6 Animations: Pure CSS (No Framer Motion)
- CSS transitions for hover/active states
- `@keyframes` for spinners and loading dots
- `IntersectionObserver` in `ScrollReveal` and `CountUp` components
- Page transitions via CSS classes (`.page-enter`, `.page-exit`, etc.)
- `prefers-reduced-motion: reduce` disables all animations

### 4.7 Icons: Hand-rolled Inline SVGs
- No icon library installed
- Every icon is an inline `<svg>` element in the component

---

## 5. Database Schema (PostgreSQL / Supabase)

### Tables

| Table | Key Columns | RLS | Purpose |
|---|---|---|---|
| `profiles` | `id` (PK, references auth.users), `name`, `leetcode_username`, `role` (student/admin), `start_date` | Yes | User profiles, extends auth.users |
| `topics` | `id` (PK), `name`, `slug` | No | Topic reference |
| `curriculum_days` | `id` (PK), `day_number` (unique), `topics` (jsonb), `description`, `youtube_links` (jsonb) | No | 45-day curriculum |
| `problems` | `id` (PK), `leetcode_number`, `title`, `difficulty`, `link`, `topic_id` | No | LeetCode problem bank (~150 problems) |
| `sheet_problems` | `id` (PK), `title`, `topic`, `topic_slug`, `url`, `problem_index` | No | 447 DSA sheet problems |
| `day_problems` | `id` (PK), `day_id` (FK), `problem_id` (FK), `is_review` | No | Day-to-problem mapping |
| `user_progress` | `id` (PK), `user_id` (FK), `problem_id`, `day_id`, `status` (solved/skipped/pending), `verification` (verified/manual/pending), `submission_url`, `solved_at` | Yes | Per-user problem solving records |
| `streaks` | `id` (PK), `user_id` (FK, unique), `current_streak`, `longest_streak`, `last_activity` | No | Materialized streak data |
| `weekly_digests` | `id` (PK), `user_id` (FK), `week_start`, `week_end`, `problems_solved`, `target_count`, etc. | No | Weekly report snapshots |
| `bookmarks` | `id` (PK), `user_id` (FK), `problem_id` | Yes | Bookmarked problems |

### Helper Functions
- `public.is_admin()` — checks if current user has role `'admin'`
- `public.handle_new_user()` — trigger on `auth.users` insert; auto-creates profile + streak row

### RLS Policies
- Profiles: users see/update own; admins see all
- User progress: users CRUD own; admins view all
- Bookmarks: users CRUD own

---

## 6. Curriculum Data

### 6.1 File Organization

| File | Size | Content |
|---|---|---|
| `src/lib/curriculum/curriculum.ts` | 854 lines | 45-day curriculum array with topics, descriptions, YouTube links, problem refs |
| `src/lib/curriculum/curriculum-enriched.ts` | 68 lines | Extends curriculum with sheet problems for specific days via DAY_TOPIC_MAP |
| `src/lib/curriculum/problems.ts` | 232 lines | `problemBank` record of ~150 LeetCode problems with id, number, title, difficulty, link, topicId |
| `src/lib/curriculum/problemSheet.ts` | 148 lines | Loads `problemSheet.json` and organizes 447+ problems into 37 topic groups |
| `src/lib/curriculum/problemSheet.json` | ~8MB | Raw 447-problem JSON array from DSA sheet |

### 6.2 How Curriculum Works
- There are **two problem sources**: `problemBank` (150 curated LC problems) and `problemSheet` (447 DSA sheet problems)
- `curriculum-enriched.ts` merges sheet problems into specific days (days 6-44) via `DAY_TOPIC_MAP`
- The `ProblemRow` component handles both types and displays them based on `getEnrichedDay()`
- `getDayProblems(dayNumber)` in `analytics.ts` returns new + review problems for a given day

---

## 7. Features: Implemented vs Unimplemented

### 7.1 COMPLETED FEATURES

| Feature | Route | Status |
|---|---|---|
| Landing/Hero page | `/` | Complete |
| Login (email + GitHub OAuth) | `/login` | Complete |
| Sign up | `/signup` | Complete |
| Logout | `/logout` | Complete |
| Dashboard with stats cards | `/dashboard` | Complete |
| Welcome greeting banner | Dashboard widget | Complete |
| Animated counter stats (5 cards) | Dashboard widget | Complete |
| GitHub-style Activity Heatmap | `/dashboard/heatmap` + widget | Complete |
| Topic mastery list with progress bars | Dashboard widget | Complete |
| Today's plan card | Dashboard widget | Complete |
| Weekly summary card | Dashboard widget | Complete |
| Weak topics list | `/dashboard/weak` + widget | Complete |
| Achievements/badges placeholder | Dashboard widget | Complete |
| Decay flags (revision reminders) | Dashboard widget | Complete |
| Streak display | Sidebar + Topbar | Complete |
| 45-Day curriculum overview | `/curriculum` | Complete |
| Day detail page | `/curriculum/[dayNumber]` | Complete |
| Daily Plan (Day N with problems) | `/daily` | Complete |
| Problem Bank (642 problems, search, filter) | `/curriculum/problems` | Complete |
| Topics grid with progress | `/curriculum/topics` | Complete |
| Topic detail page | `/curriculum/topics/[slug]` | Complete |
| Bookmarks (add/remove list) | `/curriculum/bookmarks` | Complete |
| Weekly Reports | `/digest` | Complete |
| Profile page | `/profile` | Complete |
| Settings page (decay days, daily target) | `/settings` | Complete |
| Admin: Student list | `/admin` | Complete |
| Admin: Group analytics | `/admin/analytics` | Complete |
| Sidebar navigation (5 sections, 14 items) | All authenticated pages | Complete |
| Topbar with search + streak badge | All authenticated pages | Complete |
| Mobile bottom nav | Mobile | Complete |
| Custom cursor (dot + ring) | All pages | Complete |
| ScrollReveal animations | All pages | Complete |
| Page transitions | All pages | Complete |
| Toast notifications | All pages | Complete |
| LeetCode URL verification | `/api/verify` | Complete |
| Progress CRUD API | `/api/progress` | Complete |
| Admin stats API | `/api/admin/stats` | Complete |
| Admin students API | `/api/admin/students` | Complete |
| Error boundary | `/error` | Complete |
| 404 page | `/not-found` | Complete |
| Loading state | `/loading` | Complete |
| WebToon Wizard comic theme (global) | All pages | Complete |
| Comic Card base component | All components | Complete |
| Comic Button (primary/secondary/ghost/danger) | All pages | Complete |
| Comic Badge (difficulty + semantic) | All pages | Complete |
| Comic Input with red focus glow | All pages | Complete |
| Comic ProgressBar (animated) | All pages | Complete |
| Speech bubble CSS utility | Available | Complete |
| Difficulty dot indicators | Available | Complete |
| Comic tooltip styling | Heatmap | Complete |

### 7.2 FEATURES WITH ISSUES / PARTIALLY IMPLEMENTED

| Feature | Issue | Details |
|---|---|---|
| Streak calculation | **Hardcoded** | Dashboard always shows 5 current / 12 longest — never calls `calculateStreak()` from `src/lib/utils/streak.ts` |
| Weekly stats accuracy | **Hardcoded** | `WeeklySummary` on dashboard passes `solvedCount={0}, accuracy={0}, consistency={0}` — shows hardcoded values like 75% |
| Achievements | **Placeholder only** | `Achievements` component receives `badges={[]}` and shows "No badges yet" — no actual achievement logic exists |
| Decay flags | **Always empty** | `DashboardStats.decayFlags` is explicitly set to `[]` in `dashboard/page.tsx` — decay logic is never computed |
| Progress Heatmap page | **Separate from widget** | `/dashboard/heatmap` has its own standalone page, but the `ActivityHeatmap` widget also appears on the dashboard — some duplication |
| LeetCode verification | **No UI integration** | The `/api/verify` route exists, but there's no UI button on problem rows to trigger verification via URL submission |
| Bookmark toggle on ProblemRow | **Not wired** | The `ProblemRow` component has a bookmark icon, but the actual toggle logic may not be connected properly to the API |
| Admin analytics | **Uses mock data** | `/admin/analytics` hardcodes sample stats rather than computing from real data |

### 7.3 UNIMPLEMENTED FEATURES

| Feature | Priority | Notes |
|---|---|---|
| **Email verification** in signup flow | Medium | `signUp()` returns null on success, but no confirmation UI or email resend |
| **Password reset** | Medium | No `/forgot-password` or reset flow exists |
| **Real streak calculation** from progress data | High | `calculateStreak()` in `streak.ts` exists but is never called — dashboard uses hardcoded values |
| **Decay flag computation** | High | Decay logic (topics not practiced in N days) needs to be implemented — a `settings.decayDays` toggle exists in settings but is never applied |
| **Achievement system** (earn badges for milestones) | Low | Badge definitions + earning logic needed |
| **Group comparison charts** in admin | Low | `/admin/analytics` currently shows hardcoded bar chart — needs real data aggregation |
| **Email/password update** in settings | Medium | Settings page has decay/daily-target toggles but no "change password" or "change email" |
| **LeetCode verification** from problem row | Medium | API exists but no UI to paste a submission URL inline |
| **Bookmarks sync indicator** | Low | No visual feedback when bookmark is added/removed |
| **Responsive sidebar collapse** | Medium | Sidebar is always 220px wide on all screen sizes — MobileNav exists but sidebar doesn't collapse automatically at breakpoints |
| **Search results highlighting** | Low | Problem bank search filters but doesn't highlight matching terms |
| **Dark mode toggle** | Won't do | Comic theme is already dark by design |
| **Export progress as PDF/CSV** | Low | No export functionality |
| **Email notifications / reminders** | Low | No notification system |
| **Multi-language support** | Won't do | English only |
| **Topic filtering on dashboard** | Low | No filter on TopicMastery list |
| **Sortable problem columns** | Low | Problem bank has no column sorting |
| **Pagination on problem bank** | Medium | All 642 problems render at once — should paginate or virtualize |
| **Dashboard period selector** | Low | Heatmap shows last year only — no week/month/quarter toggle |

---

## 8. Design Tokens Reference

All tokens are defined in `src/app/globals.css` under `:root`. Below is the complete reference for the WebToon Wizard theme.

### Surfaces
```
--color-surface-base:     #000000     (page bg)
--color-surface-raised:   #ff3b30     (red accent panels, badges)
--color-surface-panel:    #1a1a1a     (cards, sidebar, topbar)
--color-surface-muted:    #2a2a2a     (input bg, secondary panels)
--color-surface-overlay:  rgba(0,0,0,0.85)
--color-surface-white:    #ffffff     (dropdowns, light inserts)
```

### Text
```
--color-text-primary:     #1d1d1f     (text on red/light surfaces)
--color-text-secondary:   #ffffff     (text on dark surfaces)
--color-text-tertiary:    #d1d5db     (muted text)
--color-text-accent:      #ff3b30     (red highlights)
--color-text-muted:       #9ca3af     (very muted text)
```

### Borders
```
--color-border-dark:      #000000     (comic hard border)
--color-border-default:   #e5e7eb
--color-border-muted:     #333333
```

### Semantic Colors
```
--color-easy:     #22c55e
--color-medium:   #f59e0b
--color-hard:     #ff3b30
--color-success:  #22c55e
--color-warning:  #f59e0b
--color-danger:   #ef4444
--color-streak:   #f59e0b
```

### Key CSS Classes
```
.comic-card          — panel bg + 2px solid black border + 6px 6px 0px shadow
.comic-card--accent  — red background variant
.comic-btn           — base button (2px border, shadow, hover translate)
.comic-btn--primary  — red bg
.comic-btn--secondary — white bg
.comic-btn--ghost    — muted bg, no shadow
.comic-badge         — pill badge with border
.comic-progress      — 6px bar with border
.speech-bubble       — yellow bubble with :before/:after triangle
[data-reveal]        — scroll-reveal target (opacity 0 → 1, translateY)
```

### Spacing (different from before!)
```
--space-1: 8px    --space-2: 12px   --space-3: 16px
--space-4: 24px   --space-5: 32px   --space-6: 48px
--space-7: 80px
```

### Font Sizes (different from before!)
```
--font-size-xs: 12px    --font-size-sm: 14px
--font-size-md: 16px    --font-size-lg: 18px
--font-size-xl: 20px    --font-size-2xl: 48px
--font-size-3xl: 60px   --font-size-4xl: 72px
```

---

## 9. Critical Code Patterns

### 9.1 Adding a New Page
1. Create `src/app/<route>/page.tsx` with `'use client'` directive
2. Layout is automatically applied via `AppLayout` (sidebar + navbar added for all routes except `/`, `/login`, `/signup`)
3. Use inline styles with token references only — no raw hex values

### 9.2 Adding a New Component
1. Create file in `src/components/<category>/`
2. Import tokens as `'var(--token-name)'` in style objects
3. Use `comic-card` className for card-like containers
4. Add hover effect: `transform: translate(-2px, -2px)` + `boxShadow: 'var(--shadow-2)'`
5. Add active effect: `transform: translate(2px, 2px)` + `boxShadow: 'var(--shadow-inset)'`

### 9.3 Data Flow
```
Component → storage.ts (getProgress/saveProgress) → db/index.ts (fetchProgress/saveProgressToDb)
                                                        ↕
                                              supabase/client.ts OR localStorage
```

### 9.4 Auth Flow
```
login/page.tsx → useAuth().signInWithEmail() → supabase.auth.signInWithPassword()
                                           OR
                useAuth().signInWithGithub() → supabase.auth.signInWithOAuth() → /auth/callback
```

### 9.5 Important: No Root middleware.ts
- There is NO `src/middleware.ts` (Next.js Edge Middleware)
- Auth guard is done client-side via `AuthGuard` component or checks in `AppLayout`
- The file `src/proxy.ts` exists but is NOT a middleware — it's a utility function

---

## 10. Known Pitfalls

| Issue | Detail |
|---|---|
| **Old tokens still referenced** | Some components may still reference removed tokens like `--color-accent-gradient`, `--color-accent-primary`, `--color-surface-glass`, `--color-text-bright` — searching for these strings across all files will catch them |
| **Hardcoded dashboard stats** | Streak (5/12), weekly summary (75%), and decay flags are all hardcoded — not derived from actual progress data |
| **MobileNav is not responsive** | Sidebar is always rendered; MobileNav sits at the bottom but sidebar doesn't collapse — causes overlapping on small screens |
| **Custom cursor** | The custom cursor (red dot + ring) is always mounted. On touch devices it should be hidden. |
| **`npm run build` with --webpack** | Build is explicitly configured to use webpack, not Turbopack. The `dev` and `build` scripts both include `--webpack`. |
| **Font loading** | Comic Neue and Fredoka One are loaded via `<link>` in layout.tsx `<head>`. Ensure `display=swap` is in the Google Fonts URL. |
| **Inline style hover states** | Because styling is inline, hover states use `onMouseEnter`/`onMouseLeave` event handlers — this is intentionally done since CSS modules aren't used |
| **Red-on-black contrast** | `--color-text-accent` (#ff3b30) on black may fail WCAG AA for small text — restrict to headings/bold only |

---

## 11. Deployment

- **Host:** Vercel
- **Live URL:** https://dsa-tracker-xi-dun.vercel.app
- **Build command:** `npm run build` (next build --webpack)
- **Environment variables:** Must be set in Vercel project settings (same 4 keys as `.env.local`)
- **Supabase:** Production Supabase project must have schema from `schema.sql` applied
- **Seed data:** Run `npm run seed` after DB setup to populate curriculum + problems

---

## 12. Key Files Reference

| File | Purpose | Lines |
|---|---|---|
| `src/app/globals.css` | All design tokens + comic CSS classes | 459 |
| `src/app/layout.tsx` | Root layout (AuthProvider → ToastProvider → AppLayout) | 29 |
| `src/components/layout/AppLayout.tsx` | Shell (cursor + navbar + sidebar + content) | 34 |
| `src/components/layout/Sidebar.tsx` | 220px nav sidebar with stat card | 269 |
| `src/components/layout/Navbar.tsx` | Fixed topbar with search + streak + avatar | 221 |
| `src/components/ui/Card.tsx` | Comic-card base component | 44 |
| `src/components/ui/Button.tsx` | Comic button (4 variants) | 74 |
| `src/components/ui/Badge.tsx` | Difficulty/semantic badges | 47 |
| `src/lib/hooks/useAuth.tsx` | Auth context + provider | 117 |
| `src/lib/storage.ts` | localStorage fallback | 123 |
| `src/lib/db/index.ts` | Supabase DB abstraction | 131 |
| `src/lib/db/schema.sql` | Full Supabase schema | 172 |
| `src/lib/types.ts` | All TypeScript interfaces | 109 |
| `src/lib/mock/userData.ts` | Mock students + progress data | 359 |
| `src/lib/curriculum/curriculum.ts` | 45-day curriculum data | 854 |
| `src/lib/curriculum/problems.ts` | 150 LeetCode problems | 232 |
| `src/lib/curriculum/problemSheet.ts` | 447 DSA sheet problem loader | 148 |
| `src/lib/curriculum/problemSheet.json` | Raw 447-problem JSON data | ~1 file |
| `src/lib/utils/streak.ts` | Streak calculation (unused!) | 36 |
| `src/lib/utils/analytics.ts` | Day problems + topic mastery helpers | 47 |
| `src/components/layout/MobileNav.tsx` | Bottom mobile nav (5 tabs) | 89 |
| `src/components/ui/CountUp.tsx` | Animated number counter | 56 |
