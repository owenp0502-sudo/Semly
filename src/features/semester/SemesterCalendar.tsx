import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { select } from '@/ui/haptics';
import { Text } from '@/ui/Text';
import { useLayout } from '@/ui/useLayout';
import { fmtDay } from './format';
import { monthOf, shiftMonth } from './month';
import { dueOn, type ClassRow, type ItemRow } from './useSemester';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// What fits in a phone-sized day
const SHORT: Record<string, string> = { exam: 'Exam', quiz: 'Quiz', paper: 'Paper', project: 'Project', assignment: 'Due', reading: 'Read' };

export const isBig = (i: ItemRow) => i.type === 'exam' || (i.weight ?? 0) >= 10;

/** The first day of every month from start to end. */
export function monthsBetween(start: string, end: string): string[] {
  const out: string[] = [];
  for (let m = shiftMonth(start, 0); m <= end && out.length < 14; m = shiftMonth(m, 1)) out.push(m);
  return out;
}

type Props = {
  start: string;
  end: string;
  today: string;
  items: ItemRow[];
  classById: (id: string) => ClassRow | undefined;
  onDay: (day: string) => void;
  onItem: (i: ItemRow) => void;
};

function Tag({ item, wide, code }: { item: ItemRow; wide: boolean; code?: string | null }) {
  const done = item.status === 'done';
  const big = isBig(item) && !done;
  return (
    <View style={{ borderRadius: wide ? 8 : 5, paddingHorizontal: wide ? 8 : 2, paddingVertical: wide ? 4 : 2, backgroundColor: big ? colors.ink : '#E9E9E6', opacity: done ? 0.55 : 1 }}>
      <Text numberOfLines={1} style={{ fontSize: wide ? 12.5 : 10, lineHeight: wide ? 16 : 13, textAlign: wide ? 'left' : 'center', fontFamily: big ? font.bold : font.semibold, letterSpacing: wide ? 0 : -0.2, color: big ? colors.inkText : colors.ink, textDecorationLine: done ? 'line-through' : 'none' }}>
        {wide ? item.title : SHORT[item.type ?? ''] ?? 'Due'}
      </Text>
      {wide && code ? <Text numberOfLines={1} style={{ fontSize: 11.5, lineHeight: 15, color: big ? colors.inkMuted : colors.ash }}>{code}</Text> : null}
    </View>
  );
}

/** The whole semester as a calendar, month under month. Months that are over fold away. */
export function SemesterCalendar({ start, end, today, items, classById, onDay, onItem }: Props) {
  const { wide } = useLayout();
  const [showPast, setShowPast] = useState(false);
  const byDay = new Map<string, ItemRow[]>();
  for (const i of items) {
    const d = dueOn(i);
    if (d) byDay.set(d, [...(byDay.get(d) ?? []), i].sort((a, b) => Number(isBig(b)) - Number(isBig(a))));
  }
  const all = monthsBetween(start, end);
  const thisMonth = shiftMonth(today, 0);
  const past = all.filter((m) => m < thisMonth);
  // A term that is completely over still shows itself
  const foldable = past.length > 0 && past.length < all.length;
  const months = foldable && !showPast ? all.filter((m) => m >= thisMonth) : all;
  const fits = wide ? 3 : 2;
  const mixed = new Set(items.map((i) => i.class_id)).size > 1; // two midterms need their class next to them

  return (
    <View style={{ gap: 14 }}>
      {foldable ? (
        <Pressable accessibilityRole="button" onPress={() => { select(); setShowPast((s) => !s); }} style={{ minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: 4 }}>
          <Text style={{ fontSize: 14, fontFamily: font.semibold }}>{showPast ? 'Hide earlier months' : `Show ${past.map((m) => monthOf(m).label.split(' ')[0]).join(' and ')}`}</Text>
        </Pressable>
      ) : null}
      {months.map((m) => {
        const month = monthOf(m);
        return (
          <View key={m} style={{ backgroundColor: colors.surface, borderRadius: 28, paddingTop: wide ? 24 : 18, paddingBottom: wide ? 16 : 8, paddingHorizontal: wide ? 18 : 6, gap: 10 }}>
            <Text accessibilityRole="header" style={{ paddingHorizontal: wide ? 6 : 12, fontFamily: font.bold, fontSize: wide ? 30 : 24, lineHeight: wide ? 34 : 28, letterSpacing: -1 }}>{month.label}</Text>
            <View style={{ flexDirection: 'row' }}>
              {DOW.map((d) => <Text key={d} style={{ flex: 1, textAlign: wide ? 'left' : 'center', paddingLeft: wide ? 8 : 0, fontSize: 11, color: colors.ash }}>{d}</Text>)}
            </View>
            {month.weeks.map((w, r) => (
              <View key={r} style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#ECECEA' }}>
                {w.map((d, c) => {
                  if (!d) return <View key={c} style={{ flex: 1, minHeight: wide ? 112 : 68 }} />;
                  const due = byDay.get(d) ?? [];
                  const isToday = d === today;
                  return (
                    <View key={c} style={{ flex: 1, minWidth: 0, minHeight: wide ? 112 : 68 }}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${fmtDay(d)}${isToday ? ', today' : ''}, ${due.length ? due.map((i) => i.title).join(', ') : 'nothing due'}`}
                        onPress={() => { select(); onDay(d); }}
                        style={({ pressed }) => ({ position: 'absolute', top: 2, left: 1, right: 1, bottom: 2, borderRadius: 12, backgroundColor: pressed ? colors.chip : 'transparent' })}
                      />
                      <View pointerEvents="box-none" style={{ padding: wide ? 6 : 3, gap: wide ? 4 : 2 }}>
                        <View pointerEvents="none" style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', alignSelf: wide ? 'flex-start' : 'center', backgroundColor: isToday ? colors.ink : 'transparent' }}>
                          <Text numeric style={{ fontSize: 14, lineHeight: 18, fontFamily: isToday || due.length ? font.bold : font.medium, color: isToday ? colors.inkText : d < today ? '#8A8A87' : colors.ink }}>{Number(d.slice(8))}</Text>
                        </View>
                        {due.slice(0, due.length > fits ? fits - 1 : fits).map((i) =>
                          wide ? (
                            <Pressable key={i.id} accessibilityRole="button" accessibilityLabel={`Change ${i.title}, ${classById(i.class_id)?.code ?? ''}`} onPress={() => { select(); onItem(i); }}><Tag item={i} wide code={mixed ? classById(i.class_id)?.code ?? classById(i.class_id)?.name : null} /></Pressable>
                          ) : (
                            <View key={i.id} pointerEvents="none"><Tag item={i} wide={false} /></View>
                          ),
                        )}
                        {due.length > fits ? <Text pointerEvents="none" style={{ fontSize: wide ? 12 : 10, lineHeight: 14, textAlign: wide ? 'left' : 'center', paddingLeft: wide ? 8 : 0, fontFamily: font.semibold, color: colors.ash }}>+{due.length - fits + 1}{wide ? ' more' : ''}</Text> : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}
