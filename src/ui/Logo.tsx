import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { colors, font } from '@/theme/tokens';
import { Text } from './Text';

// An S from five strips of the semester ruler: full, left, full, right, full
const H = 2.5;
const STEP = 3.6;
const X = 5.7;
const W = 12.6;
const SHORT = 4.7;
export const LOGO_STRIPS = [0, 1, 2, 3, 4].map((i) => ({ x: i === 3 ? X + W - SHORT : X, y: 3.55 + i * STEP, w: i % 2 ? SHORT : W, h: H }));

export function LogoMark({ size = 36, onDark }: { size?: number; onDark?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Rect width={24} height={24} rx={7} fill={onDark ? colors.inkText : colors.ink} />
      {LOGO_STRIPS.map((s, i) => <Rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={0.9} fill={onDark ? colors.ink : colors.inkText} />)}
    </Svg>
  );
}

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.28 }}>
      <LogoMark size={size} />
      <Text style={{ fontFamily: font.bold, fontSize: size * 0.61, lineHeight: size * 0.75, letterSpacing: -size * 0.027 }}>Semly</Text>
    </View>
  );
}
