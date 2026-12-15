import { normalizeExtraction } from '../../../../supabase/functions/_shared/syllabus';

const raw = (over: object = {}) => ({
  isSyllabus: true,
  term: { name: 'Spring 2027', startsOn: '2027-01-18', endsOn: '2027-05-09' },
  course: { code: 'PLS 2010', name: 'Intro to Political Science', professor: { name: 'Dr. Alvarez' } },
  categories: [{ name: 'Final exam', weight: '30%' }, { name: 'Midterm', weight: 25 }],
  items: [{ title: 'Midterm', type: 'exam', dueOn: '2027-03-29', weight: '25%' }],
  policies: [{ kind: 'late', text: 'Loses 10% a day' }],
  ...over,
});

test('percent strings become numbers', () => {
  const e = normalizeExtraction(raw());
  expect(e.categories[0].weight).toBe(30);
  expect(e.items[0].weight).toBe(25);
  expect(e.items[0].needsConfirmation).toBe(false);
});

test('decimal weights are scaled to percent', () => {
  const e = normalizeExtraction(raw({ categories: [{ name: 'A', weight: 0.6 }, { name: 'B', weight: 0.4 }] }));
  expect(e.categories.map((c) => c.weight)).toEqual([60, 40]);
});

test('"Week 11" becomes a week number to confirm', () => {
  const e = normalizeExtraction(raw({ items: [{ title: 'Paper 2', dueOn: 'Week 11' }] }));
  expect(e.items[0]).toMatchObject({ dueOn: null, week: 11, needsConfirmation: true });
});

test('uncertain items are flagged', () => {
  const e = normalizeExtraction(raw({ items: [{ title: 'Final', dueOn: '2027-05-03', uncertain: true }] }));
  expect(e.items[0].needsConfirmation).toBe(true);
});

test('impossible dates are dropped and flagged', () => {
  const e = normalizeExtraction(raw({ items: [{ title: 'Quiz', dueOn: '2027-02-30' }] }));
  expect(e.items[0]).toMatchObject({ dueOn: null, needsConfirmation: true });
});

test('garbage never throws', () => {
  for (const g of [null, undefined, 'garbage', 42, { items: 'nope' }]) {
    const e = normalizeExtraction(g);
    expect(e.isSyllabus).toBe(false);
    expect(e.items).toEqual([]);
  }
});

test('unknown item types become other', () => {
  expect(normalizeExtraction(raw({ items: [{ title: 'Thing', type: 'banana', dueOn: '2027-02-01' }] })).items[0].type).toBe('other');
});
