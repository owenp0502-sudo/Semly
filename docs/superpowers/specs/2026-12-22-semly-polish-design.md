# Semly polish and Settings — design

**Ask (2026-12-22):** go through the project, make overall improvements, make it sleek and premium like a real app, with a Settings tab, and brainstorm features (the ideas go in the chat reply, not in this build). Owner earlier: "just do what you think looks best".

## What the audit found
- The only real upload failed: Gemini answered 503 (overloaded) and Semly gave up after one try. No way to retry a failed file later.
- Deadlines can't be marked done.
- Ask and Tutor are empty tabs that tell people to add a syllabus even when they have.
- Deleting a PDF leaves the original in storage when it has page images.
- Tabs reload with a spinner on every switch. Dates are typed as YYYY-MM-DD.
- App icon, favicon and home-screen icon are Expo's defaults.
- The survey promises email reminders that aren't built.

## Design
- **AI calls:** one helper tries gemini-3.8-flash twice, then gemini-3.6-flash, then gemini-3.5-flash-lite, on overload/limit/not-found errors only. A failed file has "Try again".
- **Tabs:** Today, Semester, Vault, Study, Settings. Study replaces Ask and Tutor until they exist: next exam, study guides made, files ready to organize, and one honest line about what's coming.
- **Settings:** profile card with inline edit; notes; reminder timing (says plainly it isn't sending yet); calendar links; plan; add to home screen; download my data; delete account (type DELETE); sign out; version.
- **Deadlines:** a round check on every row; undo from a small bar; re-scanning a syllabus keeps what was done.
- **Class page:** black hero with next deadline and progress; delete class.
- **Feel:** cached tab data so switches are instant, skeletons on first load, real date picker on web, new icon from the ruler motif, home-screen install files.

## Not in this build
Ask, Tutor, reminders, payments, dark mode.
