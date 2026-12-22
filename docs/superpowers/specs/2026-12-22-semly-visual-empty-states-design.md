# Visual tabs before there is anything in them — design

**Ask (2026-12-22):** more visual; when a tab is empty show how it will look, with no fake data (Today: an empty calendar, and so on). Vault: graph always up, small, tap to zoom in.

- Rule: a blank shows structure only. Real dates, real folder names and labels for kinds of things are fine; made-up classes, titles, counts or deadlines are not. Blanks are still and dashed so they don't read as loading.
- **Today:** month calendar, always there. Real dates, today marked; deadlines show as ruler marks under their day, tap a day for its list. Empty: blank next-up card, blank calendar, blank list.
- **Semester:** the ruler with numbered, empty weeks; blank week list; blank class cards.
- **Vault:** black graph card at the top, always. Tap opens it full screen with zoom, drag, titles when close, and a bar to open the picked file. Replaces the List/Graph switch. Empty: unlabeled dashed hubs and dots, and the four real folders.
- **Study:** blank exam card and a blank study guide page showing the kinds of parts a guide has.

## Choosing where files are stored

**Ask (2026-12-22):** the student can change where an upload is stored (the AI got it wrong, it is hard to sort, or they just want it elsewhere), with a note that storage is what the tutor works from.

- Before upload: "Semly decides" by default, or pick a class and, optionally, a folder.
- After: "Change" on the upload result, a move button on every vault row, in the graph and on the file page. Every move can be undone.
- Folders: the four built in, plus the student's own. A folder exists while something is in it.
- `files.sorted_by` = `semly` | `student`. A student's choice is never overridden by a scan or a re-scan. Semly still reads what the file is: a syllabus put in any folder still fills in that class's deadlines.
- Moving into Lectures, Notes or Assignments also corrects what kind of file it counts as, because study guides pick their sources by class and kind.
- The note is shown wherever a place is chosen. The tutor isn't built yet, so it says so.
