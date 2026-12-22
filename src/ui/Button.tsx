import type { ViewStyle } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { Pressy } from './motion';
import { Text } from './Text';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'inverse';
  disabled?: boolean;
  style?: ViewStyle;
  textColor?: string;
};

const look = {
  primary: { bg: colors.ink, fg: colors.inkText, border: colors.ink },
  secondary: { bg: 'transparent', fg: colors.ink, border: colors.ink },
  ghost: { bg: 'transparent', fg: colors.ink, border: 'transparent' },
  inverse: { bg: colors.surface, fg: colors.ink, border: colors.surface },
};

export function Button({ label, onPress, variant = 'primary', disabled, style, textColor }: Props) {
  // Sizing in the row belongs to the outside; the look belongs to the part that presses in
  const { flex, alignSelf, marginTop, ...inner } = style ?? {};
  const l = look[variant];
  return (
    <Pressy
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      outerStyle={{ flex, alignSelf, marginTop }}
      style={[
        {
          minHeight: 52,
          paddingHorizontal: 20,
          borderRadius: 26,
          borderWidth: 1.5,
          borderColor: l.border,
          backgroundColor: l.bg,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.35 : 1,
        },
        inner,
      ]}
    >
      <Text style={{ fontFamily: font.semibold, fontSize: 15, color: textColor ?? l.fg }}>{label}</Text>
    </Pressy>
  );
}
