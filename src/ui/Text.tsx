import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { colors, font } from '@/theme/tokens';

type Variant = 'display' | 'h1' | 'h2' | 'title' | 'body' | 'label' | 'sub' | 'small';

const styles: Record<Variant, TextStyle> = {
  display: { fontFamily: font.bold, fontSize: 44, lineHeight: 46, letterSpacing: -1.8, color: colors.ink },
  h1: { fontFamily: font.bold, fontSize: 34, lineHeight: 36, letterSpacing: -1.2, color: colors.ink },
  h2: { fontFamily: font.bold, fontSize: 24, lineHeight: 28, letterSpacing: -0.7, color: colors.ink },
  title: { fontFamily: font.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.3, color: colors.ink },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: colors.ink },
  label: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18, color: colors.ink },
  sub: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.ash },
  small: { fontFamily: font.medium, fontSize: 11, lineHeight: 14, color: colors.ash },
};

/** `numeric` turns on tabular figures for dates and numbers; it is off by default because it also widens punctuation. */
export function Text({ variant = 'body', numeric, style, ...rest }: TextProps & { variant?: Variant; numeric?: boolean }) {
  return <RNText {...rest} style={[styles[variant], numeric ? { fontVariant: ['tabular-nums'] } : null, style]} />;
}
