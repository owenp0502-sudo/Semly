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
};

const look = {
  primary: { bg: colors.ink, fg: colors.inkText, border: colors.ink },
  secondary: { bg: 'transparent', fg: colors.ink, border: colors.ink },
  ghost: { bg: 'transparent', fg: colors.ink, border: 'transparent' },
  inverse: { bg: colors.surface, fg: colors.ink, border: colors.surface },
};

export function Button({ label, onPress, variant = 'primary', disabled, style }: Props) {
  const l = look[variant];
  return (
    <Pressy
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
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
        style,
      ]}
    >
      <Text style={{ fontFamily: font.semibold, fontSize: 15, color: l.fg }}>{label}</Text>
    </Pressy>
  );
}
