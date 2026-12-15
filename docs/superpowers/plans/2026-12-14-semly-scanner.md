# Semly Scanner, Semester and Calendar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A student adds a syllabus (photos, a file or pasted text) and gets their real semester: classes, every dated item, grade weights, policies, professor info, the semester ruler, a class page and a calendar subscription link. Google sign-in is the first choice on the sign-in screen.

**Architecture:** The app uploads the original to a private Storage bucket and inserts a `files` row, then calls the `ingest` Edge Function. `ingest` reads the file, asks Gemini for structured syllabus JSON, normalizes it with pure shared code, and writes `terms`, `classes`, `grade_categories`, `items` and `policies`. Screens read those tables directly (RLS scopes them). A public `calendar` Edge Function serves ICS by the profile's secret token.

**Tech Stack:** Plan 1 stack + `expo-image-picker`, `expo-document-picker`, `expo-clipboard`; Supabase Storage and Edge Functions (Deno); Gemini REST `generateContent` with JSON output.

**Spec:** `docs/superpowers/specs/2026-12-14-semly-v1-design.md` (sections Upload, Semester, Calendar link)

## Global Constraints

- Plan 1's Global Constraints hold.
- Never invent a date, weight or policy: anything the AI marks unsure, and any item without an exact date, is saved with `needs_confirmation = true` and shown to the student to confirm.
- Uploading never asks for a class or folder.
- Accepted inputs: images (jpg, png, heic, webp), PDF, DOCX, TXT, pasted text. Max 20 MB per file, 10 photos per add.
- Gemini model comes from the `GEMINI_MODEL` secret (default `gemini-3.5-flash`); key from `GEMINI_API_KEY`. Neither is ever in the repo or the app bundle.
- Tall ruler mark = item weight ≥ 10%. Weeks start Monday.

## Review Focus

1. A syllabus with no term dates: weeks are derived from the earliest and latest item dates; nothing crashes when there are no dated items at all (the ruler hides and the items list shows "date to confirm").
2. Gemini returns malformed or partial JSON (missing fields, weights as "25%", dates like "Week 11"): normalization keeps what's valid, flags the rest for confirmation, never throws.
3. The same syllabus added twice: the second add updates the existing class (matched by code, else name) instead of creating a duplicate class.
4. Ingest fails (no API key, Gemini error, unreadable file): the file row ends `failed`, the Add screen says what happened in plain words, and the student can retry.
5. Calendar link with an unknown or empty token returns 404, never another student's calendar.

---

### Task 1: Pure semester, syllabus and calendar logic

**Files:**
- Create: `supabase/functions/_shared/syllabus.ts`, `supabase/functions/_shared/ics.ts`, `src/features/semester/weeks.ts`
- Test: `src/features/semester/__tests__/weeks.test.ts`, `src/features/semester/__tests__/syllabus.test.ts`, `src/features/semester/__tests__/ics.test.ts`

**Interfaces:**
- Produces `normalizeExtraction(raw: unknown): Extraction` where `Extraction = { isSyllabus: boolean; term: { name: string|null; startsOn: string|null; endsOn: string|null }; course: { code: string|null; name: string; meeting: string|null; professor: { name: string|null; email: string|null; office: string|null; officeHours: string|null } }; categories: { name: string; weight: number }[]; items: { title: string; type: 'exam'|'paper'|'assignment'|'quiz'|'project'|'reading'|'other'; dueOn: string|null; week: number|null; weight: number|null; needsConfirmation: boolean }[]; policies: { kind: 'late'|'drops'|'attendance'|'ai'|'grading'|'other'; text: string }[] }`. Dates are `YYYY-MM-DD` or null.
- Produces `buildIcs(items: { id: string; title: string; classCode: string|null; dueOn: string; weight: number|null }[], calName: string): string` (all-day VEVENTs, CRLF line endings, escaped text).
- Produces `termRange(termStart: string|null, termEnd: string|null, dueDates: string[]): { start: string; end: string } | null`, `weekOf(date: string, start: string): number` (1-based, Monday weeks), `buildRuler(items: { dueOn: string|null; weight: number|null }[], range, today: string): RulerWeek[]` with `RulerWeek = { n: number; start: string; marks: ('small'|'tall')[]; isCurrent: boolean; isPast: boolean }`, `heaviestWeek(weeks: RulerWeek[]): number|null`.

- [ ] **Step 1: Write failing tests** —
  - `syllabus.test.ts`: weight `"25%"` → 25; weights summing to 0.25 total (decimals) are scaled to percent; item with `dueOn: "Week 11"` → `dueOn null, week 11, needsConfirmation true`; item marked `uncertain: true` → `needsConfirmation true`; `normalizeExtraction(null)` and `normalizeExtraction('garbage')` return `isSyllabus false` with empty lists and don't throw; invalid date `2027-02-30` → null + flagged.
  - `weeks.test.ts`: `weekOf('2027-01-18','2027-01-18') === 1`, `weekOf('2027-03-15','2027-01-18') === 9`; `termRange(null,null,['2027-02-03','2027-05-04'])` starts on the Monday `2027-02-01`; `termRange(null,null,[])` is null; `buildRuler` marks weight 25 as `tall`, 3 as `small`, null weight as `small`; current week flagged from `today`; `heaviestWeek` returns the week with the most marks, ties go to the earlier week.
  - `ics.test.ts`: output starts `BEGIN:VCALENDAR` and ends `END:VCALENDAR\r\n`; an item due `2027-03-15` produces `DTSTART;VALUE=DATE:20270315` and `DTEND;VALUE=DATE:20270316`; commas and semicolons in titles are escaped; summary reads `PLS 2010: Midterm (25%)`.
- [ ] **Step 2: Run** `npx jest src/features/semester` — Expected: FAIL.
- [ ] **Step 3: Implement the three files** (no Deno or Node APIs in `_shared/*.ts`, so Jest and the Edge Functions share them).
- [ ] **Step 4: Run** `npx jest src/features/semester` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Semester, syllabus and calendar logic"`

### Task 2: Storage bucket and ingest Edge Function

**Files:**
- Create: `supabase/migrations/0003_storage_and_ingest.sql`, `supabase/functions/ingest/index.ts`, `supabase/functions/_shared/gemini.ts`, `supabase/functions/_shared/docx.ts`

**Interfaces:**
- Consumes: Task 1 `normalizeExtraction`.
- Produces: private bucket `vault`; storage policies allow a user to read/write only `vault/{auth.uid()}/...`. Column `files.error text`. Unique index `classes (user_id, lower(code))` where code is not null.
- Produces: `POST /functions/v1/ingest` body `{ fileId: string }`, auth required. Returns `{ status: 'ready', classId: string, itemCount: number, needsConfirmation: number } | { status: 'not_syllabus' } | { status: 'failed', reason: 'no_api_key'|'unreadable'|'ai_error' }`. Sets `files.status` to `ready` or `failed` (+ `error`). Upserts the class by code (else exact name), replaces that class's items/categories/policies that came from a syllabus file, sets `files.class_id`, `folder = 'syllabus'`, `doc_type = 'syllabus'`, `title = '<code> syllabus'`.
- Produces: `extractSyllabus(input: { mime: string; base64?: string; text?: string }): Promise<unknown>` in `gemini.ts` (JSON output mode, temperature 0) and `docxToText(bytes: Uint8Array): Promise<string>`.

- [ ] **Step 1: Apply migration** via the Supabase connector; then `get_advisors` security — Expected: no new findings.
- [ ] **Step 2: Deploy `ingest`** via `deploy_edge_function` (verify JWT on).
- [ ] **Step 3: Verify** with `execute_sql` that the bucket and policies exist, and that an unauthenticated call to `ingest` returns 401 (via the connector's logs or a fetch). Expected: 401.
- [ ] **Step 4: Commit** `git commit -m "Vault bucket and ingest function"`

### Task 3: Calendar Edge Function

**Files:**
- Create: `supabase/functions/calendar/index.ts`

**Interfaces:**
- Consumes: Task 1 `buildIcs`.
- Produces: `GET /functions/v1/calendar?token=<calendar_token>` (verify JWT off). Unknown or empty token → 404. Otherwise `text/calendar; charset=utf-8` with every dated item across the user's classes.

- [ ] **Step 1: Deploy** with verify JWT off.
- [ ] **Step 2: Verify** an empty token returns 404 and a seeded test user's token returns `BEGIN:VCALENDAR` (seed and remove the test user with `execute_sql`). Expected: as stated.
- [ ] **Step 3: Commit** `git commit -m "Calendar feed function"`

### Task 4: Add flow (photos, file, paste) with live progress

**Files:**
- Create: `src/features/add/upload.ts`, `src/features/add/AddFlow.tsx`, `src/features/add/messages.ts`
- Modify: `src/app/add.tsx`
- Test: `src/features/add/__tests__/messages.test.ts`, `src/features/add/__tests__/upload.test.ts`

**Interfaces:**
- Produces: `addUpload(input: { kind: 'file'; uri: string; name: string; mime: string; size: number } | { kind: 'text'; text: string }): Promise<IngestResult>`; validates type/size first (`'too_big'`, `'unsupported'` returned without uploading); uploads to `vault/{uid}/{fileId}/{name}`; inserts the `files` row; invokes `ingest`.
- Produces: `messageFor(r: IngestResult | 'too_big' | 'unsupported'): { title: string; body: string; retry: boolean }` — exact copy: no_api_key → "Semly’s scanner isn’t switched on yet" / "The AI key hasn’t been added. Your file is saved and will scan once it is."; unreadable → "We couldn’t read that file" / "Try a clearer photo, or a PDF."; ai_error → "The scan didn’t finish" / "Your file is saved. Try again in a minute."; too_big → "That file is over 20 MB"; unsupported → "Semly can read photos, PDFs, Word files and text"; not_syllabus → "Saved to your vault" / "This doesn’t look like a syllabus, so it’s filed in Unsorted for now."
- UI: three large choices (Take or choose photos, Upload a file, Paste text); then a progress card that reveals the found sections one by one (classes, deadlines, grading, policies, professor), the "Check N things" card when `needsConfirmation > 0`, and "See my semester".

- [ ] **Step 1: Write failing tests** — `messages.test.ts`: each result maps to the exact copy above; `retry` is true for `ai_error` and `unreadable`, false for `too_big`. `upload.test.ts` (Supabase mocked): a 21 MB file returns `'too_big'` and never calls storage; `application/zip` returns `'unsupported'`; a text add skips storage and inserts a `files` row with `mime: 'text/plain'` and the text; a storage error returns `{ status: 'failed', reason: 'unreadable' }` and marks the row failed.
- [ ] **Step 2: Run** `npx jest src/features/add` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx jest src/features/add` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Add flow: photos, files and pasted text"`

### Task 5: Real Today, Semester and Class screens

**Files:**
- Create: `src/features/semester/useSemester.ts`, `src/ui/Ruler.tsx`, `src/app/class/[id].tsx`, `src/features/semester/ConfirmItem.tsx`, `src/features/semester/calendarLink.ts`
- Modify: `src/app/(tabs)/index.tsx`, `src/app/(tabs)/semester.tsx`
- Test: `src/ui/__tests__/Ruler.test.tsx`, `src/features/semester/__tests__/calendarLink.test.ts`

**Interfaces:**
- Consumes: Task 1 ruler functions; tables from Plan 1.
- Produces: `useSemester(): { loading; classes; items; range; ruler; heaviest; refresh }`.
- Produces: `<Ruler weeks onSelect selected compact? />` — each week is a button labelled "Week N, K deadlines", `accessibilityState.selected` on the chosen week.
- Produces: `calendarUrl(token: string): string` → `${EXPO_PUBLIC_SUPABASE_URL}/functions/v1/calendar?token=${token}`; `webcalUrl` swaps `https://` for `webcal://`.
- Today: due this week, next up, heaviest-week heads up, classes with goals; empty state only when there are no classes. Semester: ruler + selected week's items + needs-confirmation list (tap to set a date) + "Copy calendar link". Class page: grade weights bar, policies, professor, all items.

- [ ] **Step 1: Write failing tests** — `Ruler.test.tsx`: 16 weeks render as 16 buttons; pressing week 9 calls `onSelect(9)`; selected week reports selected. `calendarLink.test.ts`: exact URL shapes above.
- [ ] **Step 2: Run** `npx jest src/ui src/features/semester` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx jest` and `npx expo export --platform web` — Expected: PASS, exit 0. Screenshot Today and Semester empty states at 390 and 1440 — no overflow.
- [ ] **Step 5: Commit** `git commit -m "Real Today, Semester and Class screens"`

### Task 6: Google first on sign-in

**Files:**
- Modify: `src/app/sign-in.tsx`
- Test: `src/features/auth/__tests__/signIn.test.tsx`

- [ ] **Step 1: Write failing test** — the first button on the screen is "Continue with Google"; pressing it calls `supabase.auth.signInWithOAuth` with `provider: 'google'`; the email option sits below an "or use your email" divider.
- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement.** **Step 4: Run** `npx jest` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Google first on sign-in"`
