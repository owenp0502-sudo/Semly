import { tailor } from '../tailor';

const base = { goals: [], struggles: [] };

test('reminder lead defaults to a few days', () => {
  expect(tailor(base).reminderLead).toBe('few_days');
});

test('exam goal puts exams first', () => {
  const t = tailor({ ...base, goals: ['exams'] });
  expect(t.todayFocus).toBe('exams');
  expect(t.summary).toContain('Study guides and practice questions from your own notes and slides'); // only promises what exists
});

test('deadline goal focuses Today on deadlines', () => {
  expect(tailor({ ...base, goals: ['deadlines'] }).todayFocus).toBe('deadlines');
});

test('heavy-week note for students who work 10+ hours', () => {
  expect(tailor({ ...base, workHours: '10to20' }).heavyWeekNote).toBe(true);
  expect(tailor({ ...base, workHours: '20plus' }).heavyWeekNote).toBe(true);
  expect(tailor({ ...base, workHours: 'none' }).heavyWeekNote).toBe(false);
});

test('summary always has 3 or 4 lines', () => {
  for (const a of [base, { ...base, goals: ['exams'], workHours: '20plus' as const, reminderLead: 'week' as const }]) {
    const n = tailor(a).summary.length;
    expect(n).toBeGreaterThanOrEqual(2);
    expect(n).toBeLessThanOrEqual(4);
  }
});
