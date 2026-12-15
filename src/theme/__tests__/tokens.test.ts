import { colors, contrastRatio, space } from '../tokens';

test('spec colors are exact', () => {
  expect(colors.paper).toBe('#F4F4F3');
  expect(colors.surface).toBe('#FFFFFF');
  expect(colors.ink).toBe('#000000');
  expect(colors.ash).toBe('#626260');
  expect(colors.line).toBe('#E2E2E0');
  expect(colors.mist).toBe('#CBCBC8');
});

test('secondary text passes 4.5:1 on paper and surface', () => {
  expect(contrastRatio(colors.ash, colors.paper)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(colors.ash, colors.surface)).toBeGreaterThanOrEqual(4.5);
});

test('space follows a 4px grid', () => {
  expect(space(4)).toBe(16);
});
