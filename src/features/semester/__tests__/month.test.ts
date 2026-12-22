import { monthOf, shiftMonth } from '../month';

test('lays a month out in Sunday-first weeks', () => {
  const m = monthOf('2026-12-22');
  expect(m.label).toBe('December 2026');
  expect(m.weeks[0]).toEqual([null, null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
  expect(m.weeks.flat().filter(Boolean)).toHaveLength(31);
  expect(m.weeks.every((w) => w.length === 7)).toBe(true);
});

test('handles leap February and turning the year', () => {
  expect(monthOf('2028-02-10').weeks.flat().filter(Boolean)).toHaveLength(29);
  expect(shiftMonth('2026-12-22', 1)).toBe('2027-01-01');
  expect(shiftMonth('2027-01-31', -1)).toBe('2026-12-01');
});
