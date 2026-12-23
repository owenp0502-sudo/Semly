import { fuzzyContains, supports } from '../../../../supabase/functions/_shared/verify';

test('a claim can’t flip or drop a “not”', () => {
  expect(supports('Late work is accepted', 'Late work is not accepted.')).toBe(false);
  expect(supports('Late work is not accepted', 'Late work is accepted until Friday.')).toBe(false);
  expect(supports('Late work isn’t accepted', 'Late work is not accepted.')).toBe(true);
  expect(supports('Calculators allowed', 'Calculators can’t be used; none allowed.')).toBe(false);
});

test('a claim can’t drop an “only” or “unless”', () => {
  expect(supports('Notes are allowed on the exam', 'Notes are allowed on the exam only with approval.')).toBe(false);
  expect(supports('Absences lower your grade', 'Absences lower your grade unless excused.')).toBe(false);
  expect(supports('Absences lower your grade unless excused', 'Absences lower your grade unless excused.')).toBe(true);
});

test('a near-match quote can’t lose a “not” or change a number', () => {
  const page = 'Late work will not be accepted after the posted deadline. The midterm exam is worth 35% of your final grade.';
  expect(fuzzyContains(page, 'Late work will be accepted after the posted deadline')).toBe(false);
  expect(fuzzyContains(page, 'The midterm exam is worth 25% of your final grade')).toBe(false);
  expect(fuzzyContains(page, 'Late work will not be accepted after posted deadline')).toBe(true); // one small word missed
});
