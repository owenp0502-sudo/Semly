import { mergeKept } from '../../../../supabase/functions/_shared/syllabus';

const f = (title: string, dueOn: string | null) => ({ title, dueOn });
const k = (id: string, title: string, day: string | null) => ({ id, title, due_at: day && `${day}T12:00:00Z` });

test('a deadline the student moved stays put, and the syllabus date is only suggested', () => {
  const r = mergeKept([f('Midterm', '2027-03-15'), f('Final', '2027-05-10')], [k('a', 'midterm ', '2027-03-19')]);
  expect(r.fresh.map((x) => x.title)).toEqual(['Final']);
  expect(r.differ).toEqual([{ itemId: 'a', old: '2027-03-19', to: '2027-03-15' }]);
});

test('the same date is neither added twice nor suggested', () => {
  expect(mergeKept([f('Midterm', '2027-03-15')], [k('a', 'Midterm', '2027-03-15')])).toEqual({ fresh: [], differ: [] });
});

test('editing one of several quizzes with the same name keeps the others', () => {
  const r = mergeKept([f('Quiz', '2027-02-01'), f('Quiz', '2027-02-08'), f('Quiz', '2027-02-15')], [k('a', 'Quiz', '2027-02-09')]);
  expect(r.fresh).toHaveLength(2);
  expect(r.differ).toEqual([]);
});
