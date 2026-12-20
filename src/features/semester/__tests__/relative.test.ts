import { relativeDue } from '../relative';

test('says how far away a deadline is in plain words', () => {
  expect(relativeDue('2027-02-10', '2027-02-10')).toBe('Today');
  expect(relativeDue('2027-02-11', '2027-02-10')).toBe('Tomorrow');
  expect(relativeDue('2027-02-13', '2027-02-10')).toBe('In 3 days');
  expect(relativeDue('2027-02-23', '2027-02-10')).toBe('In 13 days');
  expect(relativeDue('2027-02-24', '2027-02-10')).toBe('In 2 weeks');
  expect(relativeDue('2027-02-09', '2027-02-10')).toBe('Overdue');
  expect(relativeDue('2027-03-14', '2027-03-10')).toBe('In 4 days'); // across a DST change
});
