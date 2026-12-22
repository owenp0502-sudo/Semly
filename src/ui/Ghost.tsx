import { View, type DimensionValue, type ViewStyle } from 'react-native';
import { colors } from '@/theme/tokens';

/**
 * Blanks: the shape of what will be here, never made-up content.
 * They stay still and use dashed outlines, so they don't read as loading.
 */
export function GhostLine({ width, height = 8, dark, style }: { width: DimensionValue; height?: number; dark?: boolean; style?: ViewStyle }) {
  return <View style={[{ width, height, borderRadius: height / 2, backgroundColor: dark ? '#2C2C2B' : colors.line }, style]} />;
}

export function GhostBox({ children, style, dark }: { children?: React.ReactNode; style?: ViewStyle; dark?: boolean }) {
  return <View style={[{ borderWidth: 1.5, borderStyle: 'dashed', borderColor: dark ? '#4A4A48' : colors.mist, borderRadius: 20 }, style]}>{children}</View>;
}

/** Hides decoration from screen readers on every platform. */
export function Decor({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden pointerEvents="none" style={style}>{children}</View>;
}

/** Empty deadline rows: a check, a date, a title and a weight, each blank, fading out. */
export function GhostRows({ count = 3 }: { count?: number }) {
  return (
    <Decor style={{ backgroundColor: colors.surface, borderRadius: 22, overflow: 'hidden' }}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 18, paddingHorizontal: 16, borderTopWidth: i ? 1 : 0, borderTopColor: '#ECECEA', opacity: 1 - i * (0.7 / Math.max(1, count - 1)) }}>
          <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.mist }} />
          <GhostBox style={{ width: 36, height: 36, borderRadius: 10 }} />
          <View style={{ flex: 1, gap: 8 }}>
            <GhostLine width={i % 2 ? '48%' : '64%'} height={10} />
            <GhostLine width="28%" />
          </View>
          <GhostLine width={34} height={20} />
        </View>
      ))}
    </Decor>
  );
}
