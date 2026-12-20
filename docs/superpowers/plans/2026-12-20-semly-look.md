# Semly Look Sweep Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Restyle Semly per the look spec: motion kit, animated ruler, new survey, scan moment, Today hero, sign-in, sliding tab bar.

**Architecture:** React Native `Animated` (native driver where possible) in a small `src/ui/motion.tsx`; `expo-haptics` behind one helper that never throws. Screens keep their data logic; only presentation changes.

**Tech Stack:** Expo SDK 58, React Native 0.88, expo-haptics ~58.0.8, Jest + RNTL v14.

**Spec:** docs/superpowers/specs/2026-12-20-semly-look-design.md

## Global Constraints
- Black and white only: colors from `src/theme/tokens.ts`.
- Every animation is skipped when reduce-motion is on.
- Accessible roles and labels already used by tests stay (Continue, Back, Skip, Your first name, Your school, Get Pro, Start free, progressbar, tab roles).
- No price text until payments exist.

## Review Focus
- Reduce-motion on: content must render at its final state, not stuck at opacity 0.
- Haptics on web or a device without vibration: no error.
- Survey on a 360px-wide phone: two-column tiles must not overflow.
- Typing a very long name: the semester card title wraps, no overflow.
- The scan working state with text input (no page image): still shows the sweep.

---

### Task 1: Motion kit, haptics, display type, animated ruler
**Files:** Create `src/ui/motion.tsx`, `src/ui/haptics.ts`, `src/ui/RulerStrip.tsx`; modify `src/ui/Text.tsx`, `src/ui/Button.tsx`, `src/ui/Ruler.tsx`, `src/ui/EmptyState.tsx`, `src/ui/TabBar.tsx`. Tests `src/ui/__tests__/motion.test.tsx`.
**Produces:** `Pressy(props: PressableProps & {haptic?: boolean; scaleTo?: number})`, `Rise({delay?, children, style?})`, `useReducedMotion(): boolean`, `tap()`, `select()`, `success()`, `RulerStrip({weeks?: number[] /* marks per week */, filled?: number, dark?: boolean, animate?: boolean, height?: number})`, `Text` variant `display`.
- [ ] Test: `Rise` renders children visible (opacity 1) when reduce-motion is on; `tap()` resolves when haptics rejects; `Pressy` passes accessibility props and calls onPress; `RulerStrip` with `filled=3` marks 3 weeks as filled (testID per week).
- [ ] Implement; Button uses Pressy; TabBar highlight slides; EmptyState shows a RulerStrip.
- [ ] Run `npx jest src/ui` then full suite and tsc. Commit.

### Task 2: Survey
**Files:** Modify `src/features/onboarding/OnboardingFlow.tsx`, `steps.ts` (icons per option); create `src/features/onboarding/SemesterCard.tsx`. Tests: existing `flow.test.tsx` stays green plus new cases.
- [ ] Test: semester card title shows "Ana's semester" after typing Ana; progressbar now = step index + 1; offer screen shows "Free" and "Pro" and never "[PRICE]".
- [ ] Implement per spec. Run tests, tsc. Commit.

### Task 3: Scan moment
**Files:** Modify `src/features/add/AddFlow.tsx`; create `src/features/add/ScanPanel.tsx`. Test `src/features/add/__tests__/ScanPanel.test.tsx`.
- [ ] Test: ScanPanel shows the label and an accessible "Scanning" live region; status lines cycle.
- [ ] Implement tiles, ScanPanel, syllabus result hero. Commit.

### Task 4: Today hero, sign-in
**Files:** Modify `src/app/(tabs)/index.tsx`, `src/app/sign-in.tsx`; create `src/features/semester/NextUpHero.tsx` + `src/features/semester/relative.ts`. Test `relative.test.ts`.
- [ ] Test: `relativeDue(due, today)` → 'Today', 'Tomorrow', 'In 3 days', 'In 2 weeks', 'Overdue'.
- [ ] Implement hero and sign-in. Commit.

### Task 5: Visual QA
- [ ] Export web; screenshot survey (each step), offer, add/working/result, Today, sign-in at 390 and 1440 with mocked data; fix what looks off. Commit, merge, push.
