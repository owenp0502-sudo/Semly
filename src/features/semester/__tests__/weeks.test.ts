import { buildRuler, heaviestWeek, termRange, weekOf } from '../weeks';

test('weeks are 1-based from the term start', () => {
  expect(weekOf('2027-01-18', '2027-01-18')).toBe(1);
  expect(weekOf('2027-01-24', '2027-01-18')).toBe(1);
  expect(weekOf('2027-03-15', '2027-01-18')).toBe(9);
});

test('range without term dates comes from item dates, starting on a Monday', () => {
  expect(termRange(null, null, ['2027-05-04', '2027-02-03'])).toEqual({ start: '2027-02-01', end: '2027-05-04' });
  expect(termRange(null, null, [])).toBeNull();
  expect(termRange('2027-01-20', '2027-05-09', [])).toEqual({ start: '2027-01-18', end: '2027-05-09' });
});

test('ruler marks and current week', () => {
  const range = { start: '2027-01-18', end: '2027-02-07' };
  const r = buildRuler(
    [
      { dueOn: '2027-01-19', weight: 25 },
      { dueOn: '2027-01-20', weight: 3 },
      { dueOn: '2027-01-27', weight: null },
      { dueOn: null, weight: 10 },
    ],
    range,
    '2027-01-28',
  );
  expect(r).toHaveLength(3);
  expect(r[0].marks).toEqual(['tall', 'small']);
  expect(r[1].marks).toEqual(['small']);
  expect(r[1].isCurrent).toBe(true);
  expect(r[0].isPast).toBe(true);
  expect(r[2].isPast).toBe(false);
});

test('heaviest week prefers the earlier week on ties', () => {
  const w = (n: number, k: number) => ({ n, start: '', marks: Array(k).fill('small'), isCurrent: false, isPast: false });
  expect(heaviestWeek([w(1, 2), w(2, 3), w(3, 3)] as never)).toBe(2);
  expect(heaviestWeek([])).toBeNull();
});
