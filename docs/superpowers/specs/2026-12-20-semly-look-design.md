# Semly look sweep — design

**Ask (2026-12-20):** the app works but looks bland; the survey especially. Make it wow while staying sleek and premium. Owner said "just do what you think looks best", so every call below is mine.

## Intent
First-time students should feel the app is alive and built for them within ten seconds, and the scan should feel like magic. Premium comes from restraint: black and white only, big confident type, one signature motif, motion that answers touches.

## Goals / non-goals / anti-goals
- Goals: a survey that builds something visible as you answer; a scan moment worth a screenshot; a Today screen that leads with what's next; consistent press feedback and haptics; one choreographed entrance per screen.
- Non-goals: dark mode, new features, new copy beyond what the redesign needs, native-only polish.
- Anti-goals: color accents, gradients, all-caps eyebrow labels, bouncing everything, motion that slows a task down. Respect reduce-motion: entrances and loops are skipped.

## Approaches considered
1. **Motion + signature motif, mono kept (picked).** The semester ruler becomes the thread: survey progress, scan reveal, sign-in hero, Today hero. Built on React Native's own `Animated`, so no new native module except `expo-haptics`.
2. One accent color plus illustrations. More instant "pop", but breaks the mono brief the owner set at the start and reads like every study app.
3. Add Reanimated for gesture-driven physics. Smoother on native, but adds a Babel plugin and build complexity for gains the web-first app won't show yet.

## The design
- **Tokens:** palette unchanged. Type gains a `display` size (44/46, -1.8 tracking). Eyebrow labels above titles are removed where they repeat the title.
- **Motion kit (`src/ui/motion.tsx`):** `Pressy` (spring to 0.97 on press, light haptic), `Rise` (fade + 14px rise, staggered by `delay`), `useReducedMotion`. Buttons, choice tiles, cards that open things use `Pressy`.
- **Ruler:** optional `animate` grows marks from the bottom, week by week. New `RulerStrip` (decorative, no presses) for heroes and progress.
- **Survey:**
  - A black "semester card" at the top builds live: "<Name>'s semester" (or "Your semester"), school · year · major, goal chips, and a ruler strip whose weeks fill as steps complete. It is the progress bar (`progressbar` role).
  - Each step's question rises in. Name and school use one large bare input with an underline.
  - Goals and struggles are two-column tiles with an icon; tapping flips them to black with a haptic.
  - Single choices are full-width rows with a dot.
  - Summary: "You're set, <Name>." over the finished card, lines rise one by one.
  - Offer: Free and Pro side by side. Free lists what stays free; Pro lists tutor + unlimited Ask. No price shown until payments exist (fixes the "[PRICE]" bug).
- **Scan (Add):** the three ways to add become big tiles. Working state is a black panel with a scan line sweeping over a page silhouette and status lines cycling. A syllabus result shows "Found N deadlines" with the class's ruler growing in, then the checklist.
- **Today:** a black hero card: the next deadline in large type with "in 2 days / tomorrow / today", its class, then the ruler strip with this week marked. The rest stays, with `Rise` entrances.
- **Sign-in:** wordmark, a looping ruler strip, then the buttons.
- **Tab bar:** the white highlight slides between tabs.
- **EmptyState:** gains a small ruler strip so empty screens carry the motif.

## Left to the builder
Exact delays, icon picks, and wording of status lines, within the anti-goals.
