import { cropLayout } from '../crop';

test('shows only the boxed part of the page', () => {
  // page is 3:4 (w:h); box covers the top half, full width
  const c = cropLayout([0, 0, 500, 1000], 300, 0.75);
  expect(c.imageWidth).toBe(300);
  expect(c.imageHeight).toBe(400);
  expect(c.frameHeight).toBe(200);
  expect(c.left).toBe(0);
  expect(c.top).toBe(0);
});

test('zooms into a small box', () => {
  const c = cropLayout([500, 500, 750, 750], 200, 1);
  expect(c.imageWidth).toBe(800);
  expect(c.frameHeight).toBe(200);
  expect(c.left).toBe(-400);
  expect(c.top).toBe(-400);
});
