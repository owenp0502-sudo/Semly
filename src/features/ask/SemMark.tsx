import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { colors } from '@/theme/tokens';
import { useReducedMotion } from '@/ui/motion';

// Top to bottom: a big deadline over two small ones, as parts of the circle
const STRIPS = [0.2, 0.085, 0.085];

/** Sem's mark: one busy week from the semester ruler. The strips light up in turn while Sem is working. */
export function SemMark({ size = 28, busy }: { size?: number; busy?: boolean }) {
  const reduced = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!busy || reduced) return t.setValue(0);
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1200, useNativeDriver: false }));
    loop.start();
    return () => loop.stop();
  }, [busy, reduced, t]);
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', gap: size * 0.075 }}>
      {STRIPS.map((h, i) => {
        const at = (STRIPS.length - 1 - i) * 0.25; // from the bottom up
        const opacity = busy && !reduced ? t.interpolate({ inputRange: [0, at + 0.01, at + 0.2, 0.9, 1], outputRange: [0.25, 0.25, 1, 1, 0.25] }) : 1;
        return <Animated.View key={i} style={{ width: size * 0.42, height: Math.max(1.5, size * h), borderRadius: size * 0.04, backgroundColor: colors.inkText, opacity }} />;
      })}
    </View>
  );
}
