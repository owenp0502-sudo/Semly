# Semly

Your semester, scanned. Expo (React Native) app for web, iOS and Android, backed by Supabase.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill in:
   - `EXPO_PUBLIC_SUPABASE_URL` — Supabase project URL
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY` — the project's publishable key
3. `npm run web` to start the dev server.

## Scripts

- `npm test` — Jest unit and component tests
- `npm run typecheck` — TypeScript
- `npm run export:web` — static web build into `dist/`

## Database

Migrations live in `supabase/migrations/`. Row-level security checks are in `supabase/tests/rls.sql` (run inside a transaction; it rolls back).

## Deploying the web app

Vercel builds with `vercel.json` (static export, single-page rewrites). Set the two `EXPO_PUBLIC_` variables in the Vercel project. In Supabase → Authentication → URL Configuration, set the Site URL to the deployed domain and add it to Redirect URLs.

## Docs

- Design: `docs/superpowers/specs/2026-12-14-semly-v1-design.md`
- Plans: `docs/superpowers/plans/`
