import { AI_NAME } from '@/features/ask/ai';
import type { PaidPlan, Plan } from '@/lib/types';

/** Prices, features and what's open, all in one place. */
export type Billing = 'term' | 'month';

/** Flips when checkout works. Until then choosing a plan only saves the pick. */
export const CHECKOUT_OPEN = false;
export const TERM_MONTHS = 4;

export const PRICES: Record<PaidPlan, Record<Billing, number>> = {
  plus: { month: 3.99, term: 12.99 },
  pro: { month: 8.99, term: 29.99 },
};

/** The one most students should get: the black card. */
export const RECOMMENDED: Plan = 'plus';
/** Each paid plan is recommended for someone, and the badge says who. */
export const BADGE: Record<Plan, string | null> = { free: null, plus: 'Recommended', pro: 'Recommended for exams' };

type Line = { title: string; body: string };
export type PlanInfo = { id: Plan; name: string; job: string; after: string | null; lines: Line[]; bestFor: string };

export const PLANS: Record<Plan, PlanInfo> = {
  free: {
    id: 'free',
    name: 'Free',
    job: 'Everything from your classes, in one place.',
    after: null,
    lines: [
      { title: 'Vault and study guides', body: 'Slides and notes sorted by class, and turned into guides.' },
      { title: 'Your whole semester', body: 'Every deadline from your syllabi on one screen, or in your own calendar.' },
      { title: `10 questions a month for ${AI_NAME}`, body: 'Answers and quizzes from your own files.' },
    ],
    bestFor: 'Best for getting organized.',
  },
  plus: {
    id: 'plus',
    name: 'Plus',
    job: 'Know where your grade stands, and what to do next.',
    after: 'Everything in Free, and',
    lines: [
      { title: 'Grade goals', body: 'Pick the grade you want. See what you need on everything that’s left.' },
      { title: 'A plan every week', body: 'What to work on first, ranked by how much it counts.' },
      { title: `Unlimited questions for ${AI_NAME}`, body: 'Ask “Can I turn this in late?” and get the answer from your syllabus.' },
    ],
    bestFor: 'Best for most students, all term.',
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    job: 'Walk into exams ready.',
    after: 'Everything in Plus, and',
    lines: [
      { title: `${AI_NAME} as your tutor`, body: 'Practice for every class, written from your own slides and notes.' },
      { title: 'Feedback you can check', body: 'Every answer explained, with the page it came from.' },
      { title: 'Your weak spots', body: 'See which topics you keep missing before the exam does.' },
    ],
    bestFor: 'Best for hard classes and big exams.',
  },
};

type Cell = boolean | string;
/** `soon` marks what isn't built yet. */
export const COMPARE: { label: string; soon?: boolean; free: Cell; plus: Cell; pro: Cell }[] = [
  { label: 'Vault and study guides', free: true, plus: true, pro: true },
  { label: 'Every deadline from your syllabi', free: true, plus: true, pro: true },
  { label: 'Semester and calendar link', free: true, plus: true, pro: true },
  { label: 'Deadline reminders', soon: true, free: true, plus: true, pro: true },
  { label: `Questions for ${AI_NAME}`, free: '10 a month', plus: 'Unlimited', pro: 'Unlimited' },
  { label: 'Grade goals', soon: true, free: false, plus: true, pro: true },
  { label: 'Weekly plan', soon: true, free: false, plus: true, pro: true },
  { label: `${AI_NAME} as your tutor`, free: false, plus: false, pro: true },
];

export const money = (n: number) => `$${n.toFixed(2)}`;

/** How much less a term costs than paying by the month for the same time, rounded down. */
export function termSaving(plan: PaidPlan): number {
  const { month, term } = PRICES[plan];
  return Math.floor((1 - term / (month * TERM_MONTHS)) * 100);
}

/** The saving every paid plan gives at least, so one number is true for both. */
export const leastSaving = () => Math.min(termSaving('plus'), termSaving('pro'));

/** What a card shows for one way to pay, and the other way (`other`), so neither price is hidden. */
export function priceLines(plan: Plan, billing: Billing): { amount: string; per: string; note: string; other: string | null } {
  if (plan === 'free') return { amount: '$0', per: 'always', note: 'No card needed.', other: null };
  const { month, term } = PRICES[plan];
  return billing === 'month'
    ? { amount: money(month), per: 'a month', note: 'Renews monthly. Cancel any time.', other: `Or ${money(term)} for the full term, and save ${termSaving(plan)}%.` }
    : { amount: money(term), per: 'for the full term', note: `One payment for ${TERM_MONTHS} months. It doesn’t renew.`, other: `Or ${money(month)} a month.` };
}
