import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { fmtDay } from '@/features/semester/format';
import { dueOn, type ClassRow, type ItemRow } from '@/features/semester/useSemester';
import { colors, font } from '@/theme/tokens';
import { select, success, tap } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { Text } from '@/ui/Text';
import { addDays, matters, whenWord } from './plan';

type Props = { today: string; items: ItemRow[]; classById?: (id: string) => ClassRow | undefined; onDone?: (i: ItemRow, done: boolean) => void; onOpen?: (i: ItemRow) => void; children?: React.ReactNode };

/** The next seven days on one black card. Pick a day, see its tasks, check them off. */
export function DayCard({ today, items, classById, onDone, onOpen, children }: Props) {
  const [picked, setPicked] = useState(today);
  const day = picked < today ? today : picked; // left open past midnight
  const on = (d: string) => items.filter((i) => dueOn(i) === d);
  const list = on(day).sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || (b.weight ?? 0) - (a.weight ?? 0));
  const next = items.filter((i) => i.status === 'open' && dueOn(i) && dueOn(i)! > day).sort((a, b) => dueOn(a)!.localeCompare(dueOn(b)!))[0];
  const word = whenWord(day, today);

  return (
    <View style={{ backgroundColor: colors.ink, borderRadius: 30, padding: 18, gap: 18 }}>
      <View accessibilityRole="radiogroup" accessibilityLabel="Day" style={{ flexDirection: 'row' }}>
        {Array.from({ length: 7 }, (_, n) => addDays(today, n)).map((d) => {
          const sel = d === day;
          const due = on(d).filter((i) => i.status === 'open');
          return (
            <Pressable key={d} accessibilityRole="radio" accessibilityState={{ checked: sel }} accessibilityLabel={`${fmtDay(d)}, ${due.length ? `${due.length} due` : 'nothing due'}`} onPress={() => { select(); setPicked(d); }}
              style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 18, backgroundColor: sel ? colors.inkText : 'transparent' }}>
              <Text style={{ fontSize: 12, color: sel ? colors.ash : colors.inkMuted }}>{fmtDay(d).slice(0, 3)}</Text>
              <Text numeric style={{ fontSize: 19, lineHeight: 23, fontFamily: font.bold, letterSpacing: -0.5, color: sel ? colors.ink : colors.inkText }}>{Number(d.slice(8))}</Text>
              <View style={{ height: 12, width: 16, gap: 2, justifyContent: 'flex-start' }}>
                {due.slice(0, 2).map((i) => <View key={i.id} style={{ height: matters(i) ? 6 : 2.5, borderRadius: 1.5, backgroundColor: sel ? colors.ink : colors.inkText }} />)}
              </View>
            </Pressable>
          );
        })}
      </View>
      {children ?? (list.length ? (
        <View>
          {list.map((i, k) => {
            const done = i.status === 'done';
            const cls = classById?.(i.class_id);
            return (
              <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: k ? 1 : 0, borderTopColor: '#2C2C2B' }}>
                <Pressable accessibilityRole="checkbox" accessibilityLabel={`Done: ${i.title}`} accessibilityState={{ checked: done }} onPress={() => { if (done) tap(); else success(); onDone?.(i, !done); }} style={{ width: 48, minHeight: 60, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: done ? colors.inkText : '#8C8C89', backgroundColor: done ? colors.inkText : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {done ? <Icon name="check" size={14} strokeWidth={3} /> : null}
                  </View>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Change ${i.title}`} onPress={() => onOpen?.(i)} style={{ flex: 1, minWidth: 0, minHeight: 60, justifyContent: 'center', gap: 2, paddingLeft: 6, paddingRight: 6 }}>
                  <Text numberOfLines={2} style={{ fontSize: 18, lineHeight: 23, fontFamily: font.semibold, letterSpacing: -0.4, color: done ? colors.inkMuted : colors.inkText, textDecorationLine: done ? 'line-through' : 'none' }}>{i.title}</Text>
                  <Text style={{ fontSize: 14, color: colors.inkMuted }}>{[cls?.code ?? cls?.name, i.weight ? `${i.weight}% of the grade` : null].filter(Boolean).join(', ')}</Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={{ gap: 4, paddingHorizontal: 6, paddingBottom: 6 }}>
          <Text style={{ fontSize: 22, lineHeight: 27, fontFamily: font.bold, letterSpacing: -0.7, color: colors.inkText }}>{day === today && next ? `Next is ${next.title}` : `Nothing due ${word === 'today' || word === 'tomorrow' ? word : `on ${word}`}`}</Text>
          {next ? <Text style={{ fontSize: 15, lineHeight: 21, color: colors.inkMuted }}>{day === today ? `${['exam', 'quiz'].includes(next.type ?? '') ? 'It’s' : 'It’s due'} ${whenWord(dueOn(next)!, today)}, so today is open.` : `Next is ${next.title}, ${whenWord(dueOn(next)!, today)}.`}</Text> : null}
        </View>
      ))}
    </View>
  );
}
