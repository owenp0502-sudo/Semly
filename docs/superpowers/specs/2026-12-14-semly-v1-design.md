# Semly v1 — Design

## Intent
Semly turns a college student's syllabi and class materials into a semester they can't lose track of, plus an AI that knows each class. The free syllabus scanner (semester breakdown + calendar link) is the hook; the AI tutor is what students pay for all term. Built by a solo founder to sell, starting with his own school and growing nationwide.

## Goals
- A student uploads a syllabus (photo, file or pasted text) and within seconds sees every deadline, grade weight, policy and professor detail, organized by week.
- One calendar subscription URL that stays in sync with every class.
- A vault that stores everything a student uploads, auto-filed by class and type by the AI, browsable as a file list or a graph.
- Chat mode: answers questions from the student's own syllabi and files, always citing the source.
- Tutor mode (paid): practice questions per class, generated from that class's vault material, matched to the class's level, with feedback.
- Grade goal per class ("grade GPS"): target grade, current standing, what's needed.
- Reminders before deadlines by email, and web push where the device allows it.
- Paid plan via Stripe (monthly, and per term).

## Non-goals (v1)
- Native iOS/Android store releases (same codebase, shipped in v2).
- Sharing, group study or class-wide features (solo-user product for now).
- LMS integrations (Canvas sync) beyond pasting a link's text.
- School-wide syllabus database.

## Anti-goals
- Never invent a date, weight or policy. If the AI isn't sure, it asks the student to confirm rather than guessing.
- No fake/sample data in the shipped app. Empty states invite the first upload.
- Uploading must never require the student to pick a class or folder first.

## Constraints
- Solo founder, student budget: free tiers wherever possible during testing.
- AI provider: Gemini API for testing (free tier). Free-tier inputs can be used by Google to improve its products, so billing must be enabled before real students upload. Provider sits behind one interface so it can be swapped (e.g. to Claude) with config only.
- Web first. iPhone web push only works when Semly is added to the Home Screen, so email is the dependable reminder channel in v1.
- Visual design follows the approved canvas: monochrome (Paper #F4F4F3, Surface #FFFFFF, Ink #000000, Ash #626260, Line #E2E2E0, Mist #CBCBC8), Schibsted Grotesk, floating pill tab bar, the "semester ruler" as the signature element.

## Approaches considered
1. **One Expo (React Native) codebase for web, iOS and Android** — chosen. Every feature built once; web ships first, store apps later without a rewrite. Trade-off: web feels slightly less native-web than a dedicated web framework.
2. Separate Next.js web app + Expo mobile app on one backend — best per platform, roughly double the work for a solo founder.
3. Web-only (Next.js PWA) — fastest to sell, but no path into the app stores without a second app.

## Stack (decided)
- **App:** Expo SDK (latest), Expo Router, TypeScript, React Native Web. Deployed to Vercel as a static web export.
- **Backend:** Supabase — Postgres, Auth (email magic link + Google), Storage (vault files), Edge Functions (AI calls, calendar feed, Stripe webhooks, reminders), pgvector for vault search.
- **AI:** Gemini via an `ai` module inside Edge Functions with one interface: `extractSyllabus`, `classifyUpload`, `answer`, `generateQuestions`, `gradeAnswer`, `embed`.
- **Payments:** Stripe Checkout + Customer Portal; webhook sets the user's plan.
- **Email:** Resend (free tier) for reminders.
- **Web push:** standard Web Push with VAPID keys from a service worker.

## How it works

### Onboarding survey (first open)
Shown the first time someone opens Semly, before the app itself. One question per screen, big tap targets, a progress bar, Back always available, under about a minute. Answers are saved to the profile and tailor the app.

1. First name.
2. School (searchable; free text if not listed).
3. Year (freshman … grad) and major.
4. Goals, multi-select: raise my GPA, stop missing deadlines, do better on exams, keep a scholarship or GPA requirement, less stress, get into grad/law/med school.
5. Biggest struggle, multi-select: keeping track of due dates, studying effectively, starting assignments, balancing school with a job, understanding the material.
6. Hours a week they work outside school (none, under 10, 10–20, 20+), used to warn about heavy weeks and pace study plans.
7. How far ahead they want reminders (day before, few days, a week) and whether to get push notifications (asks permission only if they say yes).

Then a **tailored summary** ("Built for you: deadline alerts a week out, a heavy-week warning, and a tutor for exams") and the **Pro offer** on the same flow: what Pro adds (tutor, unlimited chat), monthly and per-term prices, Stripe Checkout. "Start free" is always visible and equally easy to find. After either choice the student lands on Add, ready to drop in a syllabus.

How answers tailor the app: default reminder timing; which features the Today screen leads with (exam-focused students see tutor prompts, deadline-focused students see the week view); copy on heavy-week warnings for students who work; which Pro benefits the offer leads with.

The survey can be retaken from Settings. Skipping is allowed from step 2 on; skipped answers fall back to defaults.

### Upload ("Add")
One Add button everywhere (Today header, Vault). Three inputs: photos (camera/library, multiple), file (PDF, DOCX, images, TXT), paste text. The student just submits; nothing else is asked.

Pipeline (Edge Function `ingest`):
1. Store the original in Storage under `vault/{user}/{upload_id}/`.
2. Extract text (PDF text layer; images and scans via Gemini's vision input; DOCX via text extraction).
3. `classifyUpload` returns: document type (syllabus, lecture, notes, assignment, study guide, announcement, other), class match (existing class id, a new class to create, or unsure), a clean title, date if any, topics, and confidence.
4. If it's a syllabus: `extractSyllabus` returns structured class info (code, name, meeting times, professor, office hours, grade weights, policies, and every dated item with week, date, title, type, weight). Items with vague dates ("around week 11", "TBA") are saved with `needs_confirmation = true`.
5. If it isn't a syllabus and mentions a date change for an existing item (e.g. "midterm moved to April 2"), Semly creates a **suggested change** the student confirms with one tap. Confirmed changes update the semester, calendar feed and reminders. (Founder's call pending; this is the default: suggest, never auto-apply.)
6. Chunk + embed text for search, chat and tutor.
7. File it: class → fixed folder (Syllabus, Lectures, Notes, Assignments). Unsure class → **Unsorted**, with a one-tap "Is this PLS 2010?" prompt.

The student can always rename or move a file; the AI's filing is a first draft.

### Semester
Built from confirmed syllabus items. Semester ruler: 16-ish weeks (derived from term dates), one mark per deadline, tall marks for weight ≥ 10%. Tap a week to list its items. Heaviest week flagged. Needs-confirmation items are visible and resolvable here.

### Calendar link
`/cal/{secret_token}.ics` served by an Edge Function; regenerates from the database on every request so calendar apps stay in sync. Token can be reset.

### Vault
- **List view (default for doing things):** search bar, classes as expandable folders with the four fixed subfolders, plus Unsorted.
- **Graph view (visual):** class hubs as large dots, files as small dots linked to their class; dots sharing topics get a faint link. Tap a dot → file preview with "Ask about this" and "Study this".

### Chat (free, limited) 
Scope picker: all classes or one class. Retrieval over syllabus data + vault chunks; every answer shows its source (file name and section/page). If the answer isn't in the student's materials, it says so. Free plan: limited messages per month; Pro: unlimited.

### Tutor (Pro)
Per class. Student picks what to study (an upcoming exam auto-suggests its week range, or chooses files/topics). Generates multiple-choice and short-answer questions from that class's vault material, at the level of the course (uses past exams/homework style if uploaded). Feedback cites the slide/page. Tracks accuracy per topic ("where you're losing points").

### Grade goal
Per class: target grade, scores the student enters as grades come back, and the score needed on remaining work to hit the target (computed from the syllabus weights, not the AI).

### Reminders
Defaults by weight: ≥ 20% → 7 days and 1 day before; 10–19% → 3 days and 1 day; < 10% → 1 day. Weekly Sunday digest email. Channels: email (default on), web push (opt-in). Scheduled Edge Function runs hourly.

### Plans
- **Free:** scanner, semester, calendar link, vault (storage cap), limited chat.
- **Pro:** unlimited chat, tutor, larger vault. Monthly and per-term prices (amounts set by founder).
Stripe Checkout → webhook updates `profiles.plan`. Customer Portal for cancel/upgrade.

## Data model (Postgres)
- `profiles` (id = auth user, name, school, year, major, goals text[], struggles text[], work_hours, reminder_lead, onboarded_at, timezone, plan, stripe_customer_id, calendar_token, notify_email, notify_push)
- `terms` (id, user_id, name, starts_on, ends_on)
- `classes` (id, user_id, term_id, code, name, meeting_info, professor json, grade_target)
- `grade_categories` (id, class_id, name, weight)
- `items` (id, class_id, title, type, due_at, week, weight, source_file_id, needs_confirmation, status)
- `policies` (id, class_id, kind, text, source_file_id)
- `files` (id, user_id, class_id nullable, folder, title, doc_type, storage_path, mime, text, topics text[], status, created_at)
- `chunks` (id, file_id, user_id, class_id, content, embedding vector, page)
- `suggestions` (id, user_id, item_id, field, old_value, new_value, source_file_id, status)
- `scores` (id, class_id, category_id, item_id nullable, earned, possible)
- `chat_messages`, `tutor_sessions`, `tutor_answers`, `push_subscriptions`, `usage` (monthly counters)
Row-level security on every table: users only ever see their own rows.

## App structure
Tabs: Today, Semester, Vault, Ask, Tutor (the canvas's four tabs plus Vault; on mobile the pill bar shows five icons). Web uses a left sidebar with the same sections.
Routes: `onboarding/[step]`, `(auth)/sign-in`, `(tabs)/index`, `(tabs)/semester`, `(tabs)/vault`, `(tabs)/ask`, `(tabs)/tutor`, `class/[id]`, `file/[id]`, `add` (modal), `settings`, `upgrade`.

## Left to the builder
Exact chunk sizes, prompt wording, retry/backoff, loading/empty-state copy (following the anti-goals), image compression before upload, file size limits.

## Open
- Whether date-change detection in non-syllabus uploads ships in v1 (default above: yes, as suggestions).
- Pro prices.
