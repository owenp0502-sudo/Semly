import { Pressable, View } from 'react-native';
import type { RulerWeek } from '@/features/semester/weeks';
import { colors, font } from '@/theme/tokens';
import { Text } from './Text';

type Props = { weeks: RulerWeek[]; selected: number | null; onSelect: (n: number) => void; height?: number };

/** The semester ruler: one column per week, one mark per deadline, tall marks for exams and big papers. */
export function Ruler({ weeks, selected, onSelect, height = 110 }: Props) {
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
            onPress={() => onSelect(w.n)}
            style={{ flex: 1, minWidth: 0, paddingTop: 6, paddingBottom: 8, paddingHorizontal: 2, borderRadius: 9, backgroundColor: on ? colors.ink : 'transparent', gap: 8 }}
          >
            <View style={{ height, justifyContent: 'flex-end', gap: 2 }}>
              {w.marks.map((m, i) => (
                <View key={i} style={{ height: m === 'tall' ? 9 : 3, borderRadius: 1.5, backgroundColor: markColor }} />
              ))}
            </View>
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
