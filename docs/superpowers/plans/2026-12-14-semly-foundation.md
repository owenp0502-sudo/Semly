# Semly Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A deployable Semly web app with the design system, five-tab shell, Supabase schema with row-level security, sign-in, and the first-open onboarding survey ending in the Pro offer.

**Architecture:** One Expo Router app (TypeScript) exported to static web. Supabase provides Postgres, Auth and (later) Storage/Edge Functions. Onboarding runs before sign-in, keeps answers on the device, and saves them to `profiles` once the student has an account.

**Tech Stack:** Expo SDK (latest), Expo Router, React Native Web, TypeScript, `@supabase/supabase-js`, `@react-native-async-storage/async-storage`, `@expo-google-fonts/schibsted-grotesk`, `react-native-svg`, Jest (`jest-expo`) + `@testing-library/react-native`.

**Spec:** `docs/superpowers/specs/2026-12-14-semly-v1-design.md`

## Later plans (not in this one)
2. Scanner, semester ruler, calendar feed. 3. Vault ingest, list and graph. 4. Chat. 5. Tutor and grade goal. 6. Stripe plans (the offer's "Get Pro" button wires in here). 7. Reminders (email + web push), plus Settings with "Retake survey".

## Global Constraints

- Colors exactly: Paper `#F4F4F3`, Surface `#FFFFFF`, Ink `#000000`, Ash `#626260`, Line `#E2E2E0`, Mist `#CBCBC8`.
- Typeface: Schibsted Grotesk (400, 500, 600, 700), tabular numerals for dates and numbers.
- Sentence case everywhere; no all-caps labels; no emoji in UI.
- Touch targets ≥ 44px; text contrast ≥ 4.5:1 (Ash on Paper passes).
- No fake or sample data. Empty states invite the first upload.
- Uploading never asks the student to pick a class or folder first.
- Tabs: Today, Semester, Vault, Ask, Tutor. Phone width: floating black pill tab bar. Width ≥ 900px: left sidebar with the same sections.
- Onboarding: one question per screen, progress bar, Back always available, skippable from step 2 on, "Start free" always visible on the offer, equally easy to find as "Get Pro".
- Secrets never in the repo: `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` come from `.env` (gitignored); `.env.example` lists them empty.

## Review Focus

1. Student closes the tab mid-survey and comes back: resumes on the same step with earlier answers kept.
2. Signed-in student who already onboarded opens the link again: goes straight to Today, never sees the survey.
3. Student says yes to push on iPhone Safari outside the Home Screen: no crash or browser error; preference saved, and a line explains notifications need Semly on the Home Screen.
4. Profile save fails after sign-in (offline, server error): answers stay on the device and save on the next launch; the student isn't sent back through the survey.
5. Very narrow (320px) and very wide (1440px) screens: nothing overflows; tab bar shows below 900px, sidebar at 900px and above.

---

### Task 1: Project scaffold, theme tokens, test setup

**Files:**
- Create: Expo app at repo root via `npx create-expo-app@latest . --template blank-typescript`, then add Expo Router per its install guide
- Create: `src/theme/tokens.ts`, `.env.example`, `jest.config.js`
- Modify: `.gitignore` (add `.env`)
- Test: `src/theme/__tests__/tokens.test.ts`

**Interfaces:**
- Produces: `colors: { paper, surface, ink, ash, line, mist, inkText: '#FFFFFF' }`, `font: { regular, medium, semibold, bold }` (font family names as loaded), `radius: { card: 22, pill: 32, chip: 12 }`, `space: (n: number) => number` (4px grid), `breakpoints: { wide: 900 }`, `contrastRatio(fg: string, bg: string): number`.

- [ ] **Step 1: Write the failing test** — `tokens.test.ts`: `expect(colors.paper).toBe('#F4F4F3')` and likewise for all six spec colors; `expect(contrastRatio(colors.ash, colors.paper)).toBeGreaterThanOrEqual(4.5)`; `expect(contrastRatio(colors.ash, colors.surface)).toBeGreaterThanOrEqual(4.5)`; `expect(space(4)).toBe(16)`.
- [ ] **Step 2: Run** `npx jest src/theme` — Expected: FAIL (module not found).
- [ ] **Step 3: Implement `src/theme/tokens.ts`** — `contrastRatio` uses WCAG relative luminance.
- [ ] **Step 4: Run** `npx jest src/theme` — Expected: PASS. Also `npx expo export --platform web` — Expected: exits 0.
- [ ] **Step 5: Commit** `git commit -m "Scaffold Expo app and theme tokens"`

### Task 2: Database schema with row-level security

**Files:**
- Create: `supabase/migrations/0001_init.sql`, `src/lib/types.ts`
- Test: `supabase/tests/rls.sql` (pgTAP-style assertions run with `supabase test db` when the CLI is available; otherwise verified in Step 4 via the Supabase connector)

**Interfaces:**
- Produces: tables from the spec's data model — `profiles`, `terms`, `classes`, `grade_categories`, `items`, `policies`, `files`, `chunks` (with `vector(768)`), `suggestions`, `scores`, `chat_messages`, `tutor_sessions`, `tutor_answers`, `push_subscriptions`, `usage`. `profiles` columns exactly: `id uuid pk references auth.users`, `name text`, `school text`, `year text`, `major text`, `goals text[] default '{}'`, `struggles text[] default '{}'`, `work_hours text`, `reminder_lead text default 'few_days'`, `notify_email bool default true`, `notify_push bool default false`, `onboarded_at timestamptz`, `timezone text`, `plan text default 'free' check (plan in ('free','pro'))`, `stripe_customer_id text`, `calendar_token text default encode(gen_random_bytes(18),'hex') unique`, `created_at timestamptz default now()`. Every user-owned table has `user_id uuid not null references auth.users on delete cascade` (or reaches it through `class_id`), RLS enabled, and a policy `using (user_id = auth.uid())` / via the owning class. Trigger `on_auth_user_created` inserts a `profiles` row. `plan` and `stripe_customer_id` are not updatable by the user (column privileges revoked from `authenticated`).
- Produces: `src/lib/types.ts` with a `Profile` type matching the columns above.

- [ ] **Step 1: Write the failing test** — `rls.sql`: as user A, `select count(*) from profiles where id = B` returns 0; as user A, `update profiles set plan='pro' where id = A` raises permission error; inserting a `classes` row with `user_id = B` while authenticated as A fails.
- [ ] **Step 2: Run** `supabase test db` — Expected: FAIL (tables missing).
- [ ] **Step 3: Write `0001_init.sql`** (enable `pgcrypto` and `vector` extensions first).
- [ ] **Step 4: Run** `supabase test db` — Expected: PASS. After the founder approves the Supabase project, apply via `apply_migration` and run `get_advisors` (security) — Expected: no "RLS disabled" findings.
- [ ] **Step 5: Commit** `git commit -m "Add schema with row-level security"`

### Task 3: Onboarding state and tailoring logic

**Files:**
- Create: `src/features/onboarding/steps.ts`, `src/features/onboarding/state.ts`, `src/features/onboarding/tailor.ts`, `src/features/onboarding/storage.ts`
- Test: `src/features/onboarding/__tests__/state.test.ts`, `tailor.test.ts`, `storage.test.ts`

**Interfaces:**
- Produces: `type StepId = 'name'|'school'|'yearMajor'|'goals'|'struggles'|'work'|'reminders'`; `STEPS: { id: StepId; title: string; kind: 'text'|'search'|'pair'|'multi'|'single'|'reminders'; options?: {value:string;label:string}[] }[]` in the spec's order with the spec's exact option labels; `type Answers = { name?: string; school?: string; year?: string; major?: string; goals: string[]; struggles: string[]; workHours?: 'none'|'lt10'|'10to20'|'20plus'; reminderLead?: 'day'|'few_days'|'week'; wantsPush?: boolean }`.
- Produces: `onboardingReducer(state: OnboardingState, action: Action): OnboardingState` with `OnboardingState = { index: number; answers: Answers }` and actions `answer`, `next`, `back`, `skip`.
- Produces: `tailor(a: Answers): { reminderLead: 'day'|'few_days'|'week'; todayFocus: 'exams'|'deadlines'; heavyWeekNote: boolean; offerLeads: ('tutor'|'chat')[]; summary: string[] }`.
- Produces: `saveDraft(s: OnboardingState): Promise<void>`, `loadDraft(): Promise<OnboardingState|null>`, `clearDraft(): Promise<void>` (AsyncStorage key `semly.onboarding.v1`).

- [ ] **Step 1: Write failing tests** —
  - `state.test.ts`: `skip` at index 0 leaves index 0 (name can't be skipped); `skip` at index 1 moves to 2; `back` at 0 stays 0; `next` at the last index sets `done: true`; multi-select `answer` toggles a value in and out.
  - `tailor.test.ts`: no `reminderLead` → `'few_days'`; goals include `'exams'` → `todayFocus === 'exams'` and `offerLeads[0] === 'tutor'`; goals only `'deadlines'` → `todayFocus === 'deadlines'`; `workHours: '10to20'` or `'20plus'` → `heavyWeekNote === true`, `'none'` → false; `summary` length 2–3 and never empty.
  - `storage.test.ts` (Review Focus 1): `saveDraft` then `loadDraft` returns the same index and answers; `clearDraft` then `loadDraft` returns null; corrupted JSON in storage → `loadDraft` returns null without throwing.
- [ ] **Step 2: Run** `npx jest src/features/onboarding` — Expected: FAIL.
- [ ] **Step 3: Implement the four files.** Goal values: `gpa`, `deadlines`, `exams`, `scholarship`, `stress`, `gradschool`; struggle values: `tracking`, `studying`, `starting`, `job`, `understanding`.
- [ ] **Step 4: Run** `npx jest src/features/onboarding` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Onboarding state, tailoring and draft storage"`

### Task 4: UI kit and responsive app shell

**Files:**
- Create: `src/ui/Text.tsx`, `src/ui/Button.tsx`, `src/ui/Card.tsx`, `src/ui/Screen.tsx`, `src/ui/EmptyState.tsx`, `src/ui/icons.tsx`, `src/ui/TabBar.tsx`, `src/ui/Sidebar.tsx`, `src/ui/useLayout.ts`
- Create: `app/_layout.tsx` (loads fonts), `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx`, `semester.tsx`, `vault.tsx`, `ask.tsx`, `tutor.tsx`
- Test: `src/ui/__tests__/TabBar.test.tsx`, `useLayout.test.ts`, `src/ui/__tests__/EmptyState.test.tsx`

**Interfaces:**
- Consumes: Task 1 tokens.
- Produces: `<Button variant="primary"|"secondary"|"ghost" onPress label />` (min height 44), `<Card>`, `<Screen title subtitle>` (scrolls; bottom padding clears the tab bar), `<EmptyState title body actionLabel onAction />`, `useLayout(): { wide: boolean }` (`wide` when width ≥ 900), `TABS = [{name:'index',label:'Today'},{name:'semester',label:'Semester'},{name:'vault',label:'Vault'},{name:'ask',label:'Ask'},{name:'tutor',label:'Tutor'}]`.
- Each tab screen shows only an `EmptyState` whose action opens the Add flow (route `/add`, a placeholder modal until Plan 3).

- [ ] **Step 1: Write failing tests** — `TabBar.test.tsx`: renders five tabs with accessible names Today, Semester, Vault, Ask, Tutor; the active tab has `accessibilityState.selected === true` and shows its label, inactive tabs are icon-only with `accessibilityLabel`. `useLayout.test.ts` (Review Focus 5): width 320 → `wide false`, 899 → false, 900 → true, 1440 → true. `EmptyState.test.tsx`: renders title and calls `onAction` when the button is pressed.
- [ ] **Step 2: Run** `npx jest src/ui` — Expected: FAIL.
- [ ] **Step 3: Implement the UI kit and shell** — the tab layout renders `TabBar` (floating pill, 64px tall, 12px side inset, 22px from bottom) when narrow and `Sidebar` when wide; match the canvas artboards `Main`, `Semester` and `Web` for spacing and type sizes (H1 34px/700/-0.035em on phone).
- [ ] **Step 4: Run** `npx jest src/ui` — Expected: PASS. `npx expo export --platform web` — Expected: exits 0.
- [ ] **Step 5: Commit** `git commit -m "UI kit and responsive five-tab shell"`

### Task 5: Onboarding screens and Pro offer

**Files:**
- Create: `app/onboarding/_layout.tsx`, `app/onboarding/[step].tsx`, `app/onboarding/summary.tsx`, `app/onboarding/offer.tsx`, `src/features/onboarding/OnboardingProvider.tsx`, `src/features/onboarding/pushPreference.ts`
- Test: `src/features/onboarding/__tests__/flow.test.tsx`, `pushPreference.test.ts`

**Interfaces:**
- Consumes: Task 3 (`STEPS`, `onboardingReducer`, `tailor`, draft storage), Task 4 UI kit.
- Produces: `OnboardingProvider` exposing `useOnboarding(): { state, dispatch, tailored }`; persists the draft after every change.
- Produces: `requestPushIfPossible(): Promise<'granted'|'denied'|'unsupported'|'needs_home_screen'>` — returns `'needs_home_screen'` on iOS Safari when not running standalone, never throws.
- Offer screen: "Get Pro" navigates to `/upgrade` (placeholder until Plan 6); "Start free" navigates to `/sign-in?next=/add`. Prices shown as `[PRICE]` placeholders until the founder sets them.

- [ ] **Step 1: Write failing tests** — `flow.test.tsx`: name step has no Skip button; school step shows Skip; Back on step 3 returns to step 2 with the step 2 answer still shown; finishing the last step shows the summary with each `tailor().summary` line; the offer shows both "Get Pro" and "Start free" as buttons. `pushPreference.test.ts` (Review Focus 3): with `navigator.standalone === false` and an iPhone user agent → `'needs_home_screen'`; with no `Notification` global → `'unsupported'`; neither throws.
- [ ] **Step 2: Run** `npx jest src/features/onboarding` — Expected: FAIL.
- [ ] **Step 3: Implement the screens and provider.** On the reminders step, choosing push on iPhone outside the Home Screen shows: "Notifications on iPhone work after you add Semly to your Home Screen. We'll email you reminders until then."
- [ ] **Step 4: Run** `npx jest src/features/onboarding` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Onboarding survey screens and Pro offer"`

### Task 6: Sign-in, profile save and routing gates

**Files:**
- Create: `src/lib/supabase.ts`, `src/features/auth/AuthProvider.tsx`, `app/sign-in.tsx`, `src/features/profile/saveOnboarding.ts`, `src/features/routing/gate.ts`
- Modify: `app/_layout.tsx` (wrap in providers, apply the gate)
- Test: `src/features/profile/__tests__/saveOnboarding.test.ts`, `src/features/routing/__tests__/gate.test.ts`

**Interfaces:**
- Consumes: Task 2 `Profile` type, Task 3 `Answers`/draft storage, `tailor`.
- Produces: `supabase` client (session persisted in AsyncStorage on native, localStorage on web).
- Produces: `toProfileUpdate(a: Answers, t: ReturnType<typeof tailor>, tz: string): Partial<Profile>` mapping `workHours → work_hours`, `reminderLead → reminder_lead` (from `t.reminderLead`), `wantsPush → notify_push`, sets `onboarded_at` to now and `timezone`.
- Produces: `saveOnboarding(userId: string): Promise<'saved'|'nothing_to_save'|'failed'>` — loads the draft, updates `profiles`, clears the draft only on success.
- Produces: `decideRoute(input: { hasDraft: boolean; signedIn: boolean; onboarded: boolean; path: string }): string | null` — returns the redirect path or null.
- Sign-in: email magic link and "Continue with Google" via Supabase Auth; after sign-in, call `saveOnboarding` then go to `next` (default `/`).

- [ ] **Step 1: Write failing tests** — `saveOnboarding.test.ts` (Review Focus 4): with a mocked Supabase returning an error → `'failed'` and the draft still loads afterwards; success → `'saved'` and `loadDraft()` returns null; `toProfileUpdate` maps `workHours: '20plus'` to `work_hours: '20plus'` and `goals` unchanged. `gate.test.ts` (Review Focus 2): not signed in and not onboarded, path `/` → `/onboarding/name`; signed in and onboarded, path `/onboarding/school` → `/`; signed in, not onboarded, has draft → null (save runs instead of redirecting); not signed in, path `/semester` with a finished draft → `/sign-in`.
- [ ] **Step 2: Run** `npx jest src/features` — Expected: FAIL.
- [ ] **Step 3: Implement.** The root layout retries `saveOnboarding` on launch whenever a signed-in user has a draft.
- [ ] **Step 4: Run** `npx jest` — Expected: all PASS. `npx expo export --platform web` — Expected: exits 0.
- [ ] **Step 5: Commit** `git commit -m "Sign-in, onboarding save and routing gates"`

### Task 7: Deploy the web build

**Files:**
- Create: `vercel.json` (static output `dist`, SPA rewrite to `/index.html`), `README.md` (setup: env vars, `npm run web`, `npm test`)

- [ ] **Step 1: Run** `npx jest && npx expo export --platform web` — Expected: tests pass, `dist/index.html` exists.
- [ ] **Step 2: Deploy** to Vercel from the GitHub repo with the two `EXPO_PUBLIC_` env vars set in the Vercel project (founder adds them in Vercel's dashboard).
- [ ] **Step 3: Verify** on the preview URL at 390px and 1440px: first open shows the name step; finishing the survey and signing in lands on Today; reloading as that user never shows the survey again.
- [ ] **Step 4: Commit** `git commit -m "Vercel config and README"`
