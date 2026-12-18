# DAS — DSA Tracker

A Next.js application for planning data structures and algorithms practice, tracking LeetCode progress, and revisiting problems over time.

## Features

| Area | What you can do |
| --- | --- |
| Dashboard (`/dashboard`) | View progress and personalized recommendations |
| My Topics (`/my-topics`) | Mark topics as learned |
| Sorted curriculum (`/curriculum/sorted`) | Browse problems by topic and see prerequisite requirements |
| Daily practice (`/practice`) | Get a daily queue and set weekly goals |
| Notebook (`/notebook`) | Save and search problem notes |
| Revision (`/revision`) | Review problems on a spaced schedule |
| Coding interviews (`/interview/coding`) | Run timed practice sessions and record reflections |
| Java roadmap (`/java-roadmap`) | Track Java learning topics |

The app also includes a problem browser, bookmarks, preparation questions, profile settings, and admin pages.

## Requirements

- Node.js 22.18 or newer and npm
- A Neon project with Managed Better Auth and the Data API enabled
- Neon CLI if you use the CLI commands below

## Local setup

1. Clone the repository and install dependencies.

   ```sh
   git clone https://github.com/veeresh0804/DAS.git
   cd DAS
   npm ci
   ```

2. Copy `.env.example` to `.env` and configure the selected Neon branch. You can also pull branch credentials with the authenticated Neon CLI.

   ```sh
   neon env pull --file .env
   ```

   Review the resulting values before continuing. Keep app-specific settings in `.env.local` and preserve any existing cookie secret when refreshing credentials.

3. Set the following values for your environment.

   | Variable | Purpose |
   | --- | --- |
   | `DATABASE_URL` | Pooled server-side database connection |
   | `DATABASE_URL_UNPOOLED` | Direct connection for migrations |
   | `NEON_AUTH_BASE_URL` | Neon Auth endpoint |
   | `NEON_AUTH_JWKS_URL` | Auth signing keys endpoint |
   | `NEON_DATA_API_URL` | Server-side Data API endpoint |
   | `NEXT_PUBLIC_NEON_DATA_API_URL` | Public Data API endpoint, matching the selected branch |
   | `NEON_AUTH_COOKIE_SECRET` | Random secret of at least 32 characters |
   | `NEXT_PUBLIC_SITE_URL` | App origin, such as `http://localhost:3000` |

   Never commit credentials or place database passwords in public variables. The example file contains placeholders only.

4. Apply migrations and seed the catalog. Confirm the connection points to the intended branch first.

   ```sh
   npm run db:migrate
   npm run seed
   neon data-api refresh-schema
   ```

   Migrations are tracked in `neon/migrations`. The seed command upserts catalog records and preserves user records. If you switch branches, update the public Data API URL and restart the app.

5. Start the development server.

   ```sh
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build the production app |
| `npm start` | Serve the production build |
| `npm test` | Run regression tests |
| `npm run typecheck` | Check TypeScript |
| `npm run lint` | Run ESLint |
| `npm run db:migrate` | Apply versioned database migrations |
| `npm run seed` | Upsert catalog data |
| `npm run curriculum:validate` | Recalculate and validate curriculum prerequisites and update catalog files |
| `npm run backend:verify -- http://localhost:3000` | Check the running app against the configured Neon branch |

Live verification creates disposable accounts and records their IDs in the OS temporary directory. Review the target branch and follow the cleanup guidance in [NEON-MIGRATION.md](NEON-MIGRATION.md) before using the cleanup script. Practice verification and cleanup scripts contain project and branch safeguards that must be reviewed for other projects.

## Deployment

For a hosted deployment, configure the environment variables above in the hosting provider and use the production app origin for `NEXT_PUBLIC_SITE_URL`. Configure the origin in Neon Auth as required. Set public variables before building, since Next.js embeds them in the client bundle. Apply migrations and seed the intended database branch before serving traffic.

Email/password authentication requires Neon Auth. GitHub sign-in also requires GitHub OAuth credentials configured in Neon Auth. Optional LeetCode verification uses `LEETCODE_SESSION` and `LEETCODE_CSRF` on the server and a trusted linked username. Manual progress tracking remains available.

## Project layout

```text
src/app/                 Next.js pages and API routes
src/components/          Shared UI and feature components
src/lib/curriculum/      Catalog data and curriculum utilities
src/lib/neon/            Neon clients, authentication and database access
src/lib/db/              Application data access
neon/migrations/         Versioned database migrations
scripts/                 Migration, seed and verification tools
tests/                   Regression tests
```

## Operations

See [NEON-MIGRATION.md](NEON-MIGRATION.md) for migration history, verification details, and authentication setup. Legacy Supabase scripts and SQL remain as historical material. The application runtime uses Neon.

This project is private.
