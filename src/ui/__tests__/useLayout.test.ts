import { layoutFor } from '../useLayout';

test('wide starts at 960px', () => {
  expect(layoutFor(320).wide).toBe(false);
  expect(layoutFor(959).wide).toBe(false);
  expect(layoutFor(960).wide).toBe(true);
  expect(layoutFor(1440).wide).toBe(true);
});
