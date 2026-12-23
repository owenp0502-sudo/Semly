# Pricing: three plans — design

**Ask (2026-12-22):** the page with all the plans should be descriptive but short, easy to see where to focus and what you get, with three plans and one that most people are steered to.

- **Each plan has one job.** Free: know what's due. Plus: know where your grade stands and what to do next. Pro: walk into exams ready (tutor).
- **Plus is the one to buy:** the only black card, first on phones, in the middle on desktop, badge "Recommended". Not "Most popular": nobody has bought anything, and Semly shows no made-up facts.
- **Prices** (founder, 2026-12-22): Plus $3.99 a month or $12.99 for the full term. Pro $8.99 a month or $29.99 for the full term. Monthly is the default view and every card also states the other price. A term is one payment for 4 months that doesn't renew.
- **Honest until checkout exists:** the page says paid plans aren't open and nothing is charged, features not built yet say "Soon", and choosing a plan only saves the pick (`profiles.plan_interest`), which also shows which plan students want.
- One set of cards, used on the plans page and the last step of the survey. "Start free" is always there.
- Everything about plans lives in `src/features/plans/plans.ts`.
- **Pro is recommended too** (2026-12-22): badge "Recommended for exams" and a black outline. Plus stays the only black card.
