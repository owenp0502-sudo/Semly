# Semly Vault Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Anything a student adds (lecture slides, notes, assignments, study guides, announcements, syllabi) is read by the AI, named, filed under the right class and folder, and shown in a Vault tab as a searchable list or a graph. Uploads that move a date become one-tap suggestions.

**Architecture:** One Gemini call per upload now returns either a syllabus extraction (Plan 2) or a "material" description: type, clean title, date, topics, a class hint, a plain-text transcription and any date changes. Pure shared code normalizes that, matches the class against the student's classes, picks the folder and matches date changes to existing items. The Vault screens read `files` directly; the graph is laid out by a pure function and drawn with `react-native-svg`.

**Tech Stack:** Plans 1–2 stack. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-14-semly-v1-design.md` (Upload steps 3, 5, 7; Vault)

## Global Constraints

- Plans 1–2 Global Constraints hold.
- Folders are fixed: Syllabus, Lectures, Notes, Assignments, plus Unsorted.
- Never guess a class: below the match threshold the file goes to Unsorted with a one-tap "Is this <class>?" suggestion.
- Date changes are never applied automatically; they become `suggestions` the student accepts or dismisses.
- The AI's title and folder are a first draft: the student can rename, move or delete any file.
- Stored transcription text is capped at 60,000 characters per file.

## Review Focus

1. A student with no classes yet uploads lecture slides: the file lands in Unsorted with no class suggestion, and nothing crashes.
2. Two classes with similar names (PLS 2010 and PLS 2100): a hint of "PLS 210" must not silently file into either; only an exact code or exact name match files automatically.
3. A date-change mention that matches no item, or matches several items, creates no suggestion.
4. Deleting a file removes its stored pages too, and a file whose storage delete fails still disappears from the list with a plain error kept on the row.
5. The graph with 0 files, 1 class, or 200 files: renders without overlap blow-up or a crash; more than 60 files per class collapse into a count bubble.

---

### Task 1: Pure vault logic

**Files:**
- Create: `supabase/functions/_shared/material.ts`, `src/features/vault/graph.ts`
- Test: `src/features/vault/__tests__/material.test.ts`, `src/features/vault/__tests__/graph.test.ts`

**Interfaces:**
- Produces `normalizeMaterial(raw: unknown): Material` with `Material = { docType: 'lecture'|'notes'|'assignment'|'study_guide'|'exam'|'announcement'|'other'; title: string; date: string|null; topics: string[]; text: string; classHint: { code: string|null; name: string|null } | null; dateChanges: { itemTitle: string; newDate: string }[] }` (topics max 8, lowercased, trimmed; text capped at 60,000).
- Produces `matchClass(hint, classes: { id: string; code: string|null; name: string }[]): { classId: string|null; suggestedClassId: string|null }` — exact code (case/space-insensitive) or exact name → `classId`; one class whose code or name contains the hint, or vice versa → `suggestedClassId`; otherwise both null.
- Produces `folderFor(docType, hasClass: boolean): 'lectures'|'notes'|'assignments'|'unsorted'` — lecture→lectures; notes, study_guide, announcement, other→notes; assignment, exam→assignments; no class → unsorted.
- Produces `matchDateChanges(changes, items: { id: string; title: string; due_at: string|null }[]): { itemId: string; oldValue: string|null; newValue: string }[]` — only when exactly one item title matches (case-insensitive, whole title equal or contains); skips no-ops.
- Produces `layoutGraph(input: { classes: {id; label}[]; files: {id; classId: string|null; topics: string[]}[] }, size: { w: number; h: number }): { nodes: { id; kind: 'class'|'file'|'more'; x; y; r; label?; count? }[]; links: { a; b; kind: 'class'|'topic' }[] }` — deterministic; class hubs on a ring, files on a smaller ring around their hub, Unsorted as its own hub; at most 60 files per hub then one `more` node; topic links between files of any class sharing a topic, at most 3 per file.

- [ ] **Step 1: Write failing tests** covering every rule above, plus Review Focus 1, 2, 3 and 5 (no classes → unsorted; "PLS 210" vs PLS 2010/PLS 2100 → no classId; ambiguous date change → none; 0 / 1 / 200 files layouts within bounds, 200 in one class → 60 files + 1 more node).
- [ ] **Step 2: Run** `npx jest src/features/vault` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx jest src/features/vault` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Vault filing, matching and graph layout logic"`

### Task 2: Ingest files everything

**Files:**
- Create: `supabase/migrations/0005_vault.sql`
- Modify: `supabase/functions/_shared/gemini.ts`, `supabase/functions/ingest/index.ts`, `src/features/add/upload.ts`, `src/features/add/messages.ts`, `src/features/add/AddFlow.tsx`
- Test: `src/features/add/__tests__/messages.test.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces: columns `files.suggested_class_id uuid references classes on delete set null`, `files.file_date date`.
- Produces: `extractDocument(input, classes: { code: string|null; name: string }[]): Promise<unknown>` returning `{ kind: 'syllabus', syllabus: <Plan 2 shape> } | { kind: 'material', material: <raw material> }`; the prompt lists the student's classes.
- Produces: ingest response adds `{ status: 'filed'; classId: string|null; suggestedClassId: string|null; folder: string; title: string; suggestions: number }` (replaces `not_syllabus`). Syllabus path unchanged. Material path writes title, doc_type, folder, class_id, suggested_class_id, file_date, topics, text, status ready, and inserts `suggestions` rows.
- `messageFor({ status: 'filed', classId: null, … })` → "Saved to Unsorted" / "Semly couldn’t tell which class this is for. Pick one in your vault."; with a class → "Filed in <Folder>" / "<title>"; `suggestions > 0` adds " It also mentions a date change for you to check." to the body.

- [ ] **Step 1: Write failing test** for the three filed messages.
- [ ] **Step 2: Run** `npx jest src/features/add` — Expected: FAIL.
- [ ] **Step 3: Implement**, apply the migration, deploy ingest, read the deployed source back.
- [ ] **Step 4: Run** `npx jest` — Expected: PASS. Advisors (security) — Expected: no findings.
- [ ] **Step 5: Commit** `git commit -m "Ingest files every upload into the vault"`

### Task 3: Vault screens

**Files:**
- Create: `src/features/vault/useVault.ts`, `src/features/vault/VaultList.tsx`, `src/features/vault/VaultGraph.tsx`, `src/app/file/[id].tsx`, `src/features/vault/fileActions.ts`
- Modify: `src/app/(tabs)/vault.tsx`
- Test: `src/features/vault/__tests__/fileActions.test.ts`, `src/features/vault/__tests__/VaultList.test.tsx`

**Interfaces:**
- Consumes: Task 1 `layoutGraph`, `folderFor`.
- Produces `useVault(): { loading; classes; files; refresh }` and `filterFiles(files, query): files` (title, topics, class code/name, case-insensitive).
- Produces `fileActions`: `renameFile(id, title)`, `moveFile(id, classId|null, folder)`, `acceptClass(id, classId, docType)`, `deleteFile(file): Promise<'deleted'|'deleted_storage_failed'>` (removes every page from storage, then the row; on storage failure still deletes the row).
- Vault tab: search box, List / Graph toggle (List default on phones, both available), Unsorted first when not empty with "Is this <class>?" buttons, then each class with its four folders and counts, expandable. File page: preview (image pages via signed URLs, PDF opens in a new tab, text shown), rename, move, delete, "Ask about this" and "Study this" buttons (go to Ask and Tutor).

- [ ] **Step 1: Write failing tests** — `fileActions.test.ts` (Supabase mocked): delete removes all `page_paths` then the row; storage error still deletes the row and returns `deleted_storage_failed`; move to Unsorted clears `class_id`. `VaultList.test.tsx`: Unsorted section shows "Is this PLS 2010?" when `suggested_class_id` is set and pressing it calls `onAccept`; search "federal" hides files without that word.
- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement.** **Step 4: Run** `npx jest` and web export — Expected: PASS, exit 0; screenshots at 390 and 1440 with mocked data.
- [ ] **Step 5: Commit** `git commit -m "Vault list, graph and file pages"`

### Task 4: Date-change suggestions on Today

**Files:**
- Create: `src/features/semester/Suggestions.tsx`
- Modify: `src/app/(tabs)/index.tsx`, `src/features/semester/useSemester.ts`
- Test: `src/features/semester/__tests__/Suggestions.test.tsx`

**Interfaces:**
- `useSemester` adds `suggestions: { id; item_id; field; old_value; new_value; source_file_id }[]` (pending only).
- `<Suggestions items suggestions onDone />`: "Midterm moved to Mon, Apr 2?" with Update and Dismiss. Update sets the item's `due_at` and `needs_confirmation = false` and the suggestion `accepted`; Dismiss sets it `dismissed`.

- [ ] **Step 1: Write failing test** — renders the sentence with the item title and formatted new date; Update calls the update for the item and the suggestion; Dismiss only updates the suggestion.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** `npx jest` — PASS.
- [ ] **Step 5: Commit** `git commit -m "Date-change suggestions on Today"`
