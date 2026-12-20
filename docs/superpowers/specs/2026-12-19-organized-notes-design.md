# Organized notes — Design (approved 2026-12-19)

## Intent
Students' notes are messy. When a note lands in the vault, Semly can rewrite it as a clean outline, with every section pointing back to the page it came from, so students trust it and can check it. Students who prefer their own notes keep them as is.

## Approaches
1. **Page-level references** — chosen. Each section shows a thumbnail of its source page; tap to open the page. Reliable on messy handwriting, cheap.
2. Spot-level references (zoom to the exact spot with an outline). More impressive, slower, costlier, and the outline sometimes lands in the wrong place.

## How it works
- After a note is filed, the result screen offers **Organize it for me** and **Keep my version**.
- Settings has **Always organize my notes** (off by default); when on, notes are organized right after filing.
- The file page shows **Organized | Original** tabs. Organized: a topic title, then sections, each a heading with a dash outline (nested by what leads into what) and a small thumbnail of its source page(s) on the right; tap opens that page full size. PDF pages show a "Page N" chip that opens the PDF; pasted text shows "From your text".
- The AI never adds facts that aren't in the note; anything it can't read becomes "[couldn't read]".
- The student can redo or delete the organized version; the original is never changed.
- The organized outline becomes the file's text for chat and the tutor; the original transcription is kept.

## Non-goals
Spot-level highlighting; editing the organized version line by line (v1 offers redo and delete).
