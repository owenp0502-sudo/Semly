import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { select } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { Text } from '@/ui/Text';
import { fmtDay } from './format';
import { ItemRow } from './ItemRow';
import { monthOf, shiftMonth } from './month';
import { dueOn, type ClassRow, type ItemRow as Item } from './useSemester';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

type Props = {
  today: string;
  items: Item[];
  classById?: (id: string) => ClassRow | undefined;
  onDone?: (item: Item, done: boolean) => void;
  /** Shown under the calendar while there is nothing to put on it. */
  blankNote?: string;
};

/** A real month with each deadline marked under its day, in the same marks as the semester ruler. */
export function MonthCalendar({ today, items, classById, onDone, blankNote }: Props) {
  const [cursor, setCursor] = useState(today);
  const [picked, setPicked] = useState(today);
  const month = monthOf(cursor);
  const byDay = new Map<string, Item[]>();
  for (const i of items) {
    const d = dueOn(i);
    if (d) byDay.set(d, [...(byDay.get(d) ?? []), i]);
  }
  const mine = byDay.get(picked) ?? [];

  const arrow = (dir: -1 | 1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'Previous month' : 'Next month'}
      onPress={() => {
        select();
        setCursor((c) => shiftMonth(c, dir));
      }}
      style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name={dir < 0 ? 'back' : 'chevron'} size={16} />
    </Pressable>
  );

  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: 28, overflow: 'hidden' }}>
      <View style={{ padding: 16, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 6 }}>
          <Text accessibilityRole="header" style={{ flex: 1, fontFamily: font.bold, fontSize: 20, letterSpacing: -0.6 }}>{month.label}</Text>
          {arrow(-1)}
          {arrow(1)}
        </View>
        <View style={{ flexDirection: 'row' }}>
          {DOW.map((d) => <Text key={d} style={{ flex: 1, textAlign: 'center', fontSize: 11, color: colors.ash }}>{d}</Text>)}
        </View>
        {month.weeks.map((w, r) => (
          <View key={r} style={{ flexDirection: 'row' }}>
            {w.map((d, c) => {
              if (!d) return <View key={c} style={{ flex: 1 }} />;
              const due = byDay.get(d) ?? [];
              const isToday = d === today;
              const on = d === picked && !isToday;
              return (
                <Pressable
                  key={c}
                  accessibilityRole="button"
                  accessibilityLabel={`${fmtDay(d)}${isToday ? ', today' : ''}, ${due.length ? `${due.length} due` : 'nothing due'}`}
                  accessibilityState={{ selected: d === picked }}
                  onPress={() => {
                    select();
                    setPicked(d);
                  }}
                  style={{ flex: 1, alignItems: 'center', minHeight: 50, gap: 3 }}
                >
                  <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: isToday ? colors.ink : 'transparent', borderWidth: on ? 1.5 : 0, borderColor: colors.ink }}>
                    <Text numeric style={{ fontSize: 15, fontFamily: isToday || due.length ? font.bold : font.medium, color: isToday ? colors.inkText : d < today ? colors.ash : colors.ink }}>{Number(d.slice(8))}</Text>
                  </View>
                  <View style={{ gap: 2, width: 16 }}>
                    {due.slice(0, 3).map((i) => (
                      <View key={i.id} testID={`mark-${d}`} style={{ height: (i.weight ?? 0) >= 10 ? 6 : 2.5, borderRadius: 1.5, backgroundColor: i.status === 'done' ? colors.mist : colors.ink }} />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <View style={{ borderTopWidth: 1, borderTopColor: '#ECECEA' }}>
        {blankNote ? (
          <Text variant="sub" style={{ padding: 18, fontSize: 14, lineHeight: 20 }}>{blankNote}</Text>
        ) : mine.length ? (
          mine.map((i, k) => <ItemRow key={i.id} item={i} cls={classById?.(i.class_id)} first={k === 0} onDone={onDone} />)
        ) : (
          <Text variant="sub" style={{ padding: 18, fontSize: 14 }}>{picked === today ? 'Nothing due today.' : `Nothing due ${fmtDay(picked)}.`}</Text>
        )}
      </View>
    </View>
  );
}
