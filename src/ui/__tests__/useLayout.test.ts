import { layoutFor } from '../useLayout';

test('wide starts at 900px', () => {
  expect(layoutFor(320).wide).toBe(false);
  expect(layoutFor(899).wide).toBe(false);
  expect(layoutFor(900).wide).toBe(true);
  expect(layoutFor(1440).wide).toBe(true);
});
