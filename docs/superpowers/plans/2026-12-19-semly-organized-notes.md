# Semly Organized Notes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A filed note can be rewritten by the AI into a clean outline whose sections each link to the source page, shown beside the untouched original; students can opt in per note or always.

**Architecture:** A new `organize` Edge Function sends the note's pages (or text) to Gemini, normalizes the result with pure shared code, and stores it in a new `note_versions` table (one per file). The app calls it from the Add result screen, from the file page, or automatically when the profile's `auto_organize` is on.

**Tech Stack:** Plans 1–3 stack. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-19-organized-notes-design.md`

## Global Constraints

- Plans 1–3 Global Constraints hold.
- Never add facts that aren't in the note; unreadable parts are the literal text `[couldn't read]`.
- The original file and its transcription are never modified; deleting the organized version leaves the file as it was.
- Outline lines render with a literal "–" dash and indentation by depth (0–3).
- References are page numbers, 1-based, within the file's page count.

## Review Focus

1. The AI cites page 0, page 9 of a 2-page note, or no page: invalid pages are dropped; a section with none left points to page 1.
2. A single-photo note and a pasted-text note: one page or "From your text"; no crash on missing images.
3. Organizing a file that isn't in Notes (e.g. a lecture): allowed, the same flow works.
4. Organize fails (no key, AI error): the file page shows a plain message and Retry; the original tab is unaffected.
5. Very long notes (60 sections): the page stays scrollable; nothing is cut silently (sections past 40 merge into a final "More" section rather than being dropped).

---

### Task 1: Pure organized-note logic

**Files:**
- Create: `supabase/functions/_shared/organize.ts`
- Test: `src/features/notes/__tests__/organize.test.ts`

**Interfaces:**
- Produces `normalizeOrganized(raw: unknown, pageCount: number): Organized` with `Organized = { title: string; sections: { heading: string; lines: { text: string; depth: 0|1|2|3 }[]; pages: number[] }[] }` — trims; drops empty lines; clamps depth; drops invalid pages, defaults to `[1]`; max 40 sections (the rest merge into a 40th "More" section); `normalizeOrganized(garbage, n)` → `{ title: 'Notes', sections: [] }`.
- Produces `toOutline(o: Organized): string` — title line, then per section the heading and `–` lines indented two spaces per depth.

- [ ] **Step 1: Write failing tests** for every rule above and Review Focus 1, 2 and 5.
- [ ] **Step 2: Run** `npx jest src/features/notes` — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `git commit -m "Organized note normalization"`

### Task 2: Database and organize function

**Files:**
- Create: `supabase/migrations/0006_organized_notes.sql`, `supabase/functions/organize/index.ts`
- Modify: `supabase/functions/_shared/gemini.ts` (add `organizeNote(parts): Promise<unknown>`), `src/lib/types.ts`

**Interfaces:**
- Produces table `note_versions (id uuid pk, user_id uuid not null, file_id uuid not null unique references files on delete cascade, title text not null, sections jsonb not null, created_at timestamptz default now())` with owner-only RLS (read, delete; writes by the function only); column `profiles.auto_organize boolean not null default false`, granted for update.
- Produces `POST /functions/v1/organize` body `{ fileId }` → `{ status: 'ready'; title: string; sections: number } | { status: 'failed'; reason: 'no_api_key'|'unreadable'|'ai_error' }`. Upserts the version on `file_id`.

- [ ] **Step 1: Apply migration; deploy; read the deployed source back; advisors clean.** (Blocked until the connector can reach the database: then run.)
- [ ] **Step 2: Commit** `git commit -m "Organize function and note versions table"`

### Task 3: Organized | Original on the file page, offer after filing, settings switch

**Files:**
- Create: `src/features/notes/OrganizedNote.tsx`, `src/features/notes/organizeActions.ts`, `src/features/notes/PageViewer.tsx`, `src/app/settings.tsx`
- Modify: `src/app/file/[id].tsx`, `src/features/add/AddFlow.tsx`, `src/ui/Sidebar.tsx`, `src/app/(tabs)/index.tsx` (settings entry)
- Test: `src/features/notes/__tests__/OrganizedNote.test.tsx`, `src/features/notes/__tests__/organizeActions.test.ts`

**Interfaces:**
- `organizeFile(fileId): Promise<OrganizeResult>` (invokes `organize`), `deleteOrganized(fileId)`, `shouldAutoOrganize(profile, result): boolean` (true only when `auto_organize` and the result is `filed` in `notes`).
- `<OrganizedNote note pageThumbs: (string|null)[] sourceKind: 'images'|'pdf'|'text' onOpenPage(n) />`: renders title, each section heading, lines as "– text" indented by depth, and per section a page button labelled "Page N" (thumbnail when an image URL exists, "From your text" for text).
- Add result for notes: "Organize it for me" / "Keep my version"; auto-organize skips the buttons and shows "Organizing…".
- Settings: Always organize my notes (switch), Retake the survey, Sign out.

- [ ] **Step 1: Write failing tests** — `OrganizedNote` renders "– Madison: control effects" with depth-1 indentation, a "Page 2" button that calls `onOpenPage(2)`, "From your text" for text sources. `organizeActions`: `shouldAutoOrganize` true only for filed+notes+on; `organizeFile` maps a function error to `{ status: 'failed', reason: 'ai_error' }`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** `npx jest` and web export — PASS; screenshots with mocked data.
- [ ] **Step 5: Commit** `git commit -m "Organized notes on the file page, after filing and in settings"`
