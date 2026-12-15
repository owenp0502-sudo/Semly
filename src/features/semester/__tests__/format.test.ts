import { countWord, fmtDay } from '../format';

test('dates print without timezone drift', () => {
  expect(fmtDay('2027-03-15')).toBe('Mon, Mar 15');
});

test('small counts are words', () => {
  expect(countWord(3)).toBe('Three');
  expect(countWord(0)).toBe('Nothing');
  expect(countWord(14)).toBe('14');
});
