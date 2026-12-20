# Semly Evidence-Checked Study Notes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Organized notes become evidence-checked study guides (summary, key terms, points, examples, tables, steps, cropped visuals) built from the note plus related class files, where every piece is proven by a verbatim quote found in Semly's own transcription.

**Architecture:** The organize function gathers sources (the note + up to 2 related class files), asks Gemini for typed blocks each with `{ source, page, quote }`, normalizes them, then runs a pure verifier that keeps only blocks whose quote is found (fuzzy, whitespace/punctuation-insensitive) in that source's stored transcription. Figures are page boxes rendered as crops in the app. PDFs gain page images at upload on web via pdf.js.

**Tech Stack:** Plans 1–4 + `pdfjs-dist` (web only, dynamically imported).

**Spec:** `docs/superpowers/specs/2026-12-19-organized-notes-design.md` (Revision section)

## Global Constraints

- Plans 1–4 Global Constraints hold.
- A block without a verified quote is never shown. Quotes must be at least 3 words (or the whole line if shorter) and are checked against the referenced source's stored text.
- Figures are only crops of the student's own page images; boxes are `[ymin, xmin, ymax, xmax]` on a 0–1000 scale, at least 40 units tall and wide.
- Related sources: same class only, at most 2, at most 20 pages in total across all sources.
- PDF page images: first 40 pages, JPEG, long side 1600px, web only.

## Review Focus

1. A quote that appears in a different source than the one it cites is dropped.
2. Every block of a section fails: the section is dropped; every section fails: organize returns `not_enough_evidence` with the plain message "Semly couldn’t back up enough of this note with your files to organize it."
3. A figure with an out-of-range, inverted or tiny box is dropped.
4. A PDF that fails to render in the browser still uploads as a PDF (no page images) and scanning works.
5. Mixed old (v1) organized versions still display.

---

### Task 1: Pure blocks, verification and crop math

**Files:**
- Modify: `supabase/functions/_shared/organize.ts`
- Create: `supabase/functions/_shared/verify.ts`, `src/features/notes/crop.ts`
- Test: `src/features/notes/__tests__/organize.test.ts`, `src/features/notes/__tests__/verify.test.ts`, `src/features/notes/__tests__/crop.test.ts`

**Interfaces:**
- `Ref = { source: string; page: number; quote: string }`; `Block = { type: 'point'; text; depth; ref } | { type: 'term'; term; definition; ref } | { type: 'example'; text; ref } | { type: 'figure'; caption; ref; box: [n,n,n,n] } | { type: 'table'; columns: string[]; rows: { cells: string[]; ref: Ref }[] } | { type: 'steps'; items: { text; ref }[] }`; `StudyNote = { version: 2; title; summary: { text; ref }[]; sections: { heading; blocks: Block[] }[]; dropped: number }`.
- `normalizeStudyNote(raw, sources: { key: string; pages: number }[]): StudyNote` — drops refs to unknown sources/pages, invalid boxes, empty text, clamps depth 0–3.
- `fuzzyContains(haystack: string, quote: string): boolean` — case/punctuation/whitespace-insensitive substring, or ≥ 80% of quote words appearing in order within a window of 1.5× the quote length.
- `verifyStudyNote(note, texts: Record<string, string>): StudyNote` — keeps blocks/rows/steps/summary lines whose ref quote passes `fuzzyContains(texts[ref.source], quote)`; drops empty sections; `dropped` counts every removed piece.
- `toOutline(note)` handles v2 (terms as "Term: definition", examples prefixed "Example:", tables as "a | b" rows, steps numbered).
- `cropLayout(box, frameWidth, imageAspect): { frameHeight; imageWidth; imageHeight; left; top }` for showing a box of a page inside a frame.

- [ ] **Step 1: Write failing tests** — each rule above plus Review Focus 1, 2 (verify part), 3, 5 (a v1 note still renders via `isStudyNote(n) === false`).
- [ ] **Step 2: Run** `npx jest src/features/notes` — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `git commit -m "Study note blocks, quote verification and crop math"`

### Task 2: PDF pages as images on web upload

**Files:**
- Create: `src/features/add/pdfPages.ts`
- Modify: `src/features/add/upload.ts`
- Test: `src/features/add/__tests__/upload.test.ts`

**Interfaces:**
- `renderPdfPages(uri: string, maxPages = 40): Promise<Blob[]>` (web; pdf.js; JPEG 0.85, long side 1600). Returns `[]` on native or on any error.
- `addUpload` for a PDF: uploads the original PDF as `storage_path`, and page JPEGs as `page_paths` when rendering returned pages.

- [ ] **Step 1: Write failing tests** (renderer injected via `jest.mock('../pdfPages')`): a PDF with 2 rendered pages uploads 3 objects (PDF + 2 JPEGs) and sets `page_paths` to the JPEGs; a renderer returning `[]` uploads only the PDF with `page_paths` `[]` (Review Focus 4).
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Commit** `git commit -m "Render PDF pages to images on web upload"`

### Task 3: Organize v2 function

**Files:**
- Modify: `supabase/functions/organize/index.ts`, `supabase/functions/_shared/gemini.ts`, `supabase/functions/ingest/index.ts` (prefer `page_paths` images over the PDF when both exist; keep `mime` of pages)

**Interfaces:**
- Sources: `A` = this file; `B`, `C` = related files (same `class_id`, `doc_type` in lecture/notes/study_guide, ready, most shared topics then newest; excluding this file), keeping the 20-page cap. Each source sends page images (or text) and is verified against its `files.text`.
- Response adds `{ status: 'not_enough_evidence' }`; stored `sections` holds the whole `StudyNote` JSON; `sources` map `{ A: fileId, B: fileId, … }` stored alongside (`note_versions.sources jsonb`, migration 0007).

- [ ] **Step 1:** Write code; migration 0007 (`alter table note_versions add column sources jsonb not null default '{}'`). Deploy once the database is reachable.
- [ ] **Step 2: Commit** `git commit -m "Organize v2: related sources and evidence check"`

### Task 4: Study note view

**Files:**
- Modify: `src/features/notes/OrganizedNote.tsx`, `src/app/file/[id].tsx`, `src/features/notes/organizeActions.ts`
- Create: `src/features/notes/Crop.tsx`
- Test: `src/features/notes/__tests__/OrganizedNote.test.tsx`

**Interfaces:**
- `<OrganizedNote note sources: Record<string, { title: string; thumbs: (string|null)[]; kind: 'images'|'pdf'|'text' }> onOpenPage(sourceKey, page) />` — renders summary, headings, term callouts ("Term" bold + definition), "– " points by depth, examples in a tinted "Example" block, tables, numbered steps, figure crops with caption; each block's ref as a small labelled thumbnail ("Page 2" or "Lecture 7, p. 12"); a "N parts left out because Semly couldn’t find them in your files." line when `dropped > 0`.
- `organizeMessage({ status: 'not_enough_evidence' })` → the Review Focus 2 sentence.

- [ ] **Step 1: Write failing tests** — term, example, table, steps and figure render; a ref from source B labels with that file's title; the dropped line appears; a v1 note still renders.
- [ ] **Step 2–4:** FAIL → implement → PASS; web export; screenshots with mocked data.
- [ ] **Step 5: Commit** `git commit -m "Study note view with evidence thumbnails and crops"`
