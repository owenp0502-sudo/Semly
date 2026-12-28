import { termRange } from '../weeks';

test('range without term dates comes from item dates, starting on a Monday', () => {
  expect(termRange(null, null, ['2027-05-04', '2027-02-03'])).toEqual({ start: '2027-02-01', end: '2027-05-04' });
  expect(termRange(null, null, [])).toBeNull();
  expect(termRange('2027-01-20', '2027-05-09', [])).toEqual({ start: '2027-01-18', end: '2027-05-09' });
});
