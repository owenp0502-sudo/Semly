export const colors = {
  paper: '#F4F4F3',
  surface: '#FFFFFF',
  ink: '#000000',
  ash: '#626260',
  line: '#E2E2E0',
  mist: '#CBCBC8',
  inkText: '#FFFFFF',
  inkMuted: '#BDBDBA',
  chip: '#F0F0EE',
} as const;

export const font = {
  regular: 'SchibstedGrotesk_400Regular',
  medium: 'SchibstedGrotesk_500Medium',
  semibold: 'SchibstedGrotesk_600SemiBold',
  bold: 'SchibstedGrotesk_700Bold',
} as const;

export const radius = { card: 22, pill: 32, chip: 12 } as const;

export const breakpoints = { wide: 960, columns: 1180 } as const;

export const space = (n: number): number => n * 4;

function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrastRatio(fg: string, bg: string): number {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
