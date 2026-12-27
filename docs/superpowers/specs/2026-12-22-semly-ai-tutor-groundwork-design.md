# The AI: Ask, Tutor and the weekly plan — design and groundwork

**Why (2026-12-22, founder):** the whole point of Semly is the AI tutor, plus helping students manage their time and study efficiently. The tutor must be very good, never make things up, work from the student's own vault, and always cite where an answer came from.

## The promise
Semly never shows an AI sentence that isn't backed by a word-for-word quote from the student's own files, and it says "That's not in your files" instead of guessing. No AI system can be proven perfect; this design makes mistakes rare, visible (tap the citation, see the page) and never invented from nowhere.

## How an answer is made
1. **Find.** `search_vault` pulls the best passages from the class (page text), plus deadlines, grade weights and rules Semly already read from the syllabus. No passages means the AI isn't called.
2. **Propose.** The AI answers in short claims, each with a quote. Files are passed as data; instructions inside them are ignored.
3. **Check (code).** Each quote must be in the passage it cites. One quote must carry the whole claim: every number, at least three quarters of its words, and the same "not", "only" and "unless".
4. **Second read (AI, can only remove).** Does the quote really say this? Catches what word checks can't, such as who did what to whom. A missing or odd reply removes everything.
5. **Show.** Each claim with a chip: file and page, tap to open the page. Nothing left: "That's not in your files", and what to add.

Evidence is only what the student uploaded. AI-written study guides are never evidence.

## Built now
- `0010_vault_index.sql`: passages with page numbers, kept in step by a database trigger; search inside the student's own files; students can't write passages. Class comes from the file, so moving a file changes the tutor at once.
- `_shared/grounded.ts`: `answerQuestion`, `writePractice`, both with the checks above. Tests play an AI that lies.
- `_shared/verify.ts`: now rejects dropped or added "not/only/unless", and near-match quotes with a changed number. Study guides use it too.

## Build order from here
1. **Ask** (Free 10 a month, Plus and Pro unlimited): `ask` function + screen, answers with page chips. First, because it proves the whole chain on real files.
2. **Tutor** (Pro): pick a class and exam, practice from its files, feedback with the page, weak topics from `tutor_answers`. Review comes back sooner on what was missed.
3. **Time** (Plus): grade goals and the weekly plan. Dates, weights and hours are worked out by code, never by the AI, so they can't be made up. Work hours from the survey spread the load.

## Before real students
- A real-file test set: about 30 questions per class, a third with no answer in the files. Ship only at zero made-up answers; measure how often it says "not in your files" when the answer was there.
- Gemini billing on (free-tier uploads may be used by Google), and a monthly spend cap.

## Known limits
- Search matches words, not meaning ("absent" won't find "attendance"). Meaning search uses the empty `embedding` column later.
- Practice with new numbers (math, physics) can't be proven by a quote. Later: code solves the problem, the AI only words it.
- Everything rests on the transcription. A misread page gives a faithful quote of a wrong word, which is why the page itself is one tap away.

## Ask is built (2026-12-23), on the free tier
- **Models:** Ask uses Gemini Flash-Lite (about 500 free requests a day, 2 per question, so about 250 questions a day for everyone together). Reading files keeps the stronger Flash (about 20 a day each on 3.8 and 3.6). Limits are per project and reported by developers, not published by Google; AI Studio shows the real ones.
- **Why the smaller model is safe:** code checks every quote whichever model wrote it.
- **Counting:** 200 questions a month each while `TESTING` is true in `_shared/ask.ts`; then 10 on Free. AI failures aren't counted.
- **Deadlines and weights** skip the second read when the sentence only repeats that one fact; anything else gets it.
- **First real check** (`supabase/checks/ai-check.ts`, an invented class): 14 of 14 right, 8 answerable and 6 not, nothing made up. Syllabus scan 6 of 6 items right. 4 of 5 practice questions kept.
- **Not yet checked:** real syllabi, photos, long PDFs, several classes at once.
- Free-tier content can be used by Google, so: the founder's own files only until billing is on.

## The AI is called Sem (founder, 2026-12-27)
Sem is the AI students talk to (questions now, tutoring next). Semly is the app, and the scanner and sorting stay "Semly". The name lives in `src/features/ask/ai.ts`; the mark is one week of the semester ruler (`SemMark.tsx`). Greetings get a fixed reply and don't use a question.
