import { View, type ViewProps } from 'react-native';
import { colors, radius } from '@/theme/tokens';

export function Card({ style, dark, ...rest }: ViewProps & { dark?: boolean }) {
  return (
    <View
      {...rest}
      style={[{ backgroundColor: dark ? colors.ink : colors.surface, borderRadius: radius.card, padding: 18, gap: 10 }, style]}
    />
  );
}
