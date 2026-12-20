import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { colors } from '@/theme/tokens';
import { EASE_OUT, NATIVE, useReducedMotion } from './motion';

type Props = {
  /** Marks per week; a 3 or more is drawn as one tall mark on top. */
  weeks: number[];
  /** Weeks before this index are drawn solid; the rest are dimmed. Defaults to all. */
  filled?: number;
  dark?: boolean;
  animate?: boolean;
  height?: number;
};

/** A decorative semester ruler: Semly's signature, used in heroes, progress and empty states. */
export function RulerStrip({ weeks, filled = weeks.length, dark, animate = true, height = 40 }: Props) {
  const reduced = useReducedMotion();
  const grow = useRef(weeks.map(() => new Animated.Value(animate ? 0 : 1))).current;
  useEffect(() => {
    if (!animate || reduced === null) return;
    if (reduced) return grow.forEach((g) => g.setValue(1));
    const a = Animated.stagger(
      35,
      grow.map((g) => Animated.timing(g, { toValue: 1, duration: 420, easing: EASE_OUT, useNativeDriver: NATIVE })),
    );
    a.start();
    return () => a.stop();
  }, [animate, reduced, grow]);

  const on = dark ? colors.inkText : colors.ink;
  const off = dark ? '#3A3A39' : colors.mist;
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height }}>
      {weeks.map((n, i) => {
        const color = i < filled ? on : off;
        const marks = Math.max(1, Math.min(n, 4));
        return (
          <Animated.View
            key={i}
            style={{ flex: 1, gap: 2, justifyContent: 'flex-end', height, transformOrigin: 'bottom', transform: [{ scaleY: grow[i] ?? 1 }] }}
          >
            {Array.from({ length: marks }, (_, k) => (
              <View key={k} testID={`strip-mark-${i}-${k}`} style={{ height: n >= 3 && k === 0 ? 8 : 3, borderRadius: 1.5, backgroundColor: color }} />
            ))}
          </Animated.View>
        );
      })}
    </View>
  );
}
