# Neon migration — November 16, 2026

Project: `cold-poetry-24696984`, organization: `org-flat-shadow-16123667` (DAS).

## Changes

- Reused the existing project and preserved unrelated local environment settings. The Neon CLI/plugin and agent skills are installed; no duplicate MCP configuration was added.
- Enabled Managed Better Auth and the PostgREST-compatible Data API, first on the isolated `neon-migration` branch, then on `production`.
- Replaced runtime Supabase clients with Neon clients and a same-origin Next.js authentication proxy. Email/password signup, login, logout, and protected pages retain the existing application flow.
- Added server-side profile bootstrap, row-level isolation, restricted profile updates, trusted verification protections, atomic topic updates, and a transactional learning reset. Versioned migrations live in `neon/migrations`; their checksums prevent silent edits after application.
- Restored 4,114 public LeetCode problem records and 314 preparation questions. The compact browser catalog remains under 1 MB. This restores catalog metadata, not deleted Supabase accounts or personal progress.
- Fixed recommendation inputs, filtered-section rendering, persisted solve controls, progress pagination, profile saves, input validation, and unsafe redirect handling. Preserved the existing streak algorithm, theme tokens, bookmarks, and report features; demo reports are labeled.
- Added live backend checks and regression tests, including a browser token regression: opaque session tokens must never be used as Data API JWTs.
- Updated dependencies to address the audit findings. Legacy Supabase SQL/scripts and dependencies remain as historical migration material; application runtime uses Neon.

## Local operation

The CLI stores the selected branch in `.neon` and its server credentials in the ignored `.env`. App-specific settings are in ignored `.env.local`; `.env.example` contains placeholders only. Preserve `NEON_AUTH_COOKIE_SECRET` when refreshing credentials.

```sh
neon checkout production
neon env pull --file .env
npm run db:migrate
npm run seed
neon data-api refresh-schema
npm run dev
```

After changing branches, copy `NEON_DATA_API_URL` to `NEXT_PUBLIC_NEON_DATA_API_URL` in `.env.local` and restart Next.js. Never copy `DATABASE_URL` into a public variable. Migrations require the direct `DATABASE_URL_UNPOOLED`; application SQL uses the pooled connection.

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm audit
npm run backend:verify -- http://localhost:3000
```

The live verifier creates disposable accounts named `DSA migration test` using `example.invalid` addresses and records their IDs in the OS temporary directory. They must be removed after verification. Never run fixture cleanup against unrelated users.

## Verification and remaining setup

Live checks cover signup/login/logout, profiles, manual progress, original solve dates, concurrent topic updates, Java roadmap data, bookmarks, cross-user isolation, forbidden admin access, trusted verification fields, reset behavior, and both catalogs. Browser checks confirmed learned-topic and solved-problem persistence after reload and search filtering.

Final checks: 13 regression tests passed; all 16 live checks passed against the production branch using the optimized Next.js build; typecheck and build passed; ESLint reported zero errors and nine existing warnings; npm audit reported zero vulnerabilities. Disposable test accounts were removed after verification. Browser proof is saved in `artifacts/neon-progress.jpg` from the isolated test branch.

GitHub OAuth requires your GitHub OAuth application credentials in Neon Auth. Until configured, use email/password. Automatic LeetCode verification requires valid optional LeetCode access credentials and a trusted username link; manual progress is available. Existing report demos remain demos. Public web hosting and production email delivery have not been provisioned.

The `neon-migration` branch is retained temporarily under its seven-day expiry policy. Production is the app's selected branch. Initial audit details are in `AUDIT-2026-11-15.md`; this document records the subsequent migration and fixes.
