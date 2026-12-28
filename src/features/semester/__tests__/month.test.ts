import { fitRow, monthOf, shiftMonth, termWeeks } from '../month';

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

test('a term is one unbroken run of Sunday-first weeks', () => {
  const w = termWeeks('2027-01-21', '2027-05-14');
  expect(w[0][0]).toBe('2027-01-17');
  expect(w[w.length - 1][6]).toBe('2027-05-15');
  expect(w).toHaveLength(17);
  expect(new Set(w.flat()).size).toBe(17 * 7);
  expect(termWeeks('2027-05-14', '2027-01-01')).toHaveLength(1);
});

test('rows shrink to fit the screen, within reason', () => {
  expect(fitRow(510, 17, 20, 40)).toBe(30);
  expect(fitRow(200, 17, 20, 40)).toBe(20);
  expect(fitRow(900, 4, 20, 40)).toBe(40);
});
