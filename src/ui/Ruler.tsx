import { useEffect, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import type { RulerWeek } from '@/features/semester/weeks';
import { colors, font } from '@/theme/tokens';
import { select } from './haptics';
import { EASE_OUT, NATIVE, useReducedMotion } from './motion';
import { Text } from './Text';

type Props = { weeks: RulerWeek[]; selected: number | null; onSelect: (n: number) => void; height?: number; animate?: boolean };

/** The semester ruler: one column per week, one mark per deadline, tall marks for exams and big papers. */
export function Ruler({ weeks, selected, onSelect, height = 110, animate = true }: Props) {
  const reduced = useReducedMotion();
  const grow = useRef<Animated.Value[]>([]).current;
  while (grow.length < weeks.length) grow.push(new Animated.Value(animate ? 0 : 1));
  // Marks grow up from the baseline week by week the first time the ruler appears
  useEffect(() => {
    if (!animate || reduced === null) return;
    if (reduced) return grow.forEach((g) => g.setValue(1));
    const a = Animated.stagger(28, grow.map((g) => Animated.timing(g, { toValue: 1, duration: 460, easing: EASE_OUT, useNativeDriver: NATIVE })));
    a.start();
    return () => a.stop();
  }, [animate, reduced, grow, weeks.length]);
  return (
    <View style={{ flexDirection: 'row', gap: 3, alignItems: 'flex-end' }}>
      {weeks.map((w) => {
        const on = w.n === selected;
        const markColor = on ? colors.inkText : w.isPast ? colors.mist : colors.ink;
        const k = w.marks.length;
        return (
          <Pressable
            key={w.n}
            accessibilityRole="button"
            accessibilityLabel={`Week ${w.n}, ${k} ${k === 1 ? 'deadline' : 'deadlines'}`}
            accessibilityState={{ selected: on }}
            onPress={() => {
              select();
              onSelect(w.n);
            }}
            style={{ flex: 1, minWidth: 0, paddingTop: 6, paddingBottom: 8, paddingHorizontal: 2, borderRadius: 9, backgroundColor: on ? colors.ink : 'transparent', gap: 8 }}
          >
            <Animated.View style={{ height, justifyContent: 'flex-end', gap: 2, transformOrigin: 'bottom', transform: [{ scaleY: grow[w.n - 1] ?? 1 }] }}>
              {w.marks.map((m, i) => (
                <View key={i} style={{ height: m === 'tall' ? 9 : 3, borderRadius: 1.5, backgroundColor: markColor }} />
              ))}
            </Animated.View>
            <View style={{ height: 2, borderRadius: 1, backgroundColor: w.isCurrent ? (on ? colors.inkText : colors.ink) : 'transparent' }} />
            <Text
              numeric
              style={{ textAlign: 'center', fontSize: 10, fontFamily: on || w.isCurrent ? font.bold : font.medium, color: on ? colors.inkText : w.isCurrent ? colors.ink : colors.ash }}
            >
              {w.n}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
