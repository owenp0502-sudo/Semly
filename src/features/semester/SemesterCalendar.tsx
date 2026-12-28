import { useEffect, useRef } from 'react';
import { Animated, Pressable, useWindowDimensions, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { select } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { EASE_OUT, NATIVE, useReducedMotion } from '@/ui/motion';
import { Text } from '@/ui/Text';
import { useLayout } from '@/ui/useLayout';
import { fmtDay } from './format';
import { monthOf, shortMonth, termWeeks } from './month';
import { dueOn, type ClassRow, type ItemRow } from './useSemester';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// What fits in a phone-sized day
const SHORT: Record<string, string> = { exam: 'Exam', quiz: 'Quiz', paper: 'Paper', project: 'Project', assignment: 'Due', reading: 'Read' };
const SOFT = '#E9E9E6';

export const isBig = (i: ItemRow) => i.type === 'exam' || (i.weight ?? 0) >= 10;
const isOpen = (i: ItemRow) => i.status !== 'done';

/** Deadlines by day, the ones that matter most first. */
export function byDay(items: ItemRow[]): Map<string, ItemRow[]> {
  const out = new Map<string, ItemRow[]>();
  for (const i of items) {
    const d = dueOn(i);
    if (d) out.set(d, [...(out.get(d) ?? []), i]);
  }
  for (const list of out.values()) list.sort((a, b) => Number(isOpen(b)) - Number(isOpen(a)) || Number(isBig(b)) - Number(isBig(a)));
  return out;
}

const spoken = (d: string, today: string, due: ItemRow[]) => `${fmtDay(d)}${d === today ? ', today' : ''}, ${due.length ? due.map((i) => i.title).join(', ') : 'nothing due'}`;

/** Grows out of the date that was tapped, or settles back into the whole term. */
export function Zoom({ from, out, children }: { from?: { x: number; y: number }; out?: boolean; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced === null) return;
    if (reduced) return v.setValue(1);
    const a = Animated.timing(v, { toValue: 1, duration: 340, easing: EASE_OUT, useNativeDriver: NATIVE });
    a.start();
    return () => a.stop();
  }, [reduced, v]);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [out ? 1.12 : 0.72, 1] });
  return <Animated.View style={{ opacity: v, transform: [{ scale }], transformOrigin: `${from?.x ?? 50}% ${from?.y ?? 50}%` }}>{children}</Animated.View>;
}

type TermProps = { start: string; end: string; today: string; items: ItemRow[]; classById: (id: string) => ClassRow | undefined; rowHeight: number; onPick: (day: string, at: { x: number; y: number }) => void };

/** The whole semester at once: one row a week, sized so nothing scrolls. Black days hold something big. */
export function TermGrid({ start, end, today, items, classById, rowHeight: h, onPick }: TermProps) {
  // Names fit in the days well before the sidebar does, so tablets get them too
  const wide = useWindowDimensions().width >= 700;
  const weeks = termWeeks(start, end);
  const days = byDay(items);
  const rail = wide ? 54 : 34;
  return (
    <View>
      <View style={{ flexDirection: 'row', paddingLeft: rail, height: 22, alignItems: 'center' }}>
        {DOW.map((d) => <Text key={d} style={{ flex: 1, textAlign: wide ? 'left' : 'center', paddingLeft: wide ? 8 : 0, fontSize: 11, color: colors.ash }}>{d}</Text>)}
      </View>
      {weeks.map((w, r) => {
        // A week belongs to the month most of its days are in; the rail names each month once
        const turn = r === 0 || w[3].slice(0, 7) !== weeks[r - 1][3].slice(0, 7) ? w[3] : null;
        return (
          <View key={w[0]} style={{ flexDirection: 'row', height: h, borderTopWidth: 1, borderTopColor: '#F0F0EE' }}>
            <View style={{ width: rail, justifyContent: 'center', paddingLeft: wide ? 4 : 2 }}>
              {turn ? <Text style={{ fontSize: wide ? 14 : 12, fontFamily: font.bold, letterSpacing: -0.2 }}>{shortMonth(turn)}</Text> : null}
            </View>
            {w.map((d, c) => {
              const due = days.get(d) ?? [];
              const open = due.filter(isOpen);
              const big = open.some(isBig);
              const isToday = d === today;
              const inTerm = d >= start && d <= end;
              const first = open[0] ?? due[0];
              const dark = big;
              return (
                <Pressable key={d} accessibilityRole="button" accessibilityLabel={spoken(d, today, due)} onPress={() => { select(); onPick(d, { x: ((c + 0.5) / 7) * 100, y: ((r + 0.5) / weeks.length) * 100 }); }}
                  style={({ pressed }) => ({ flex: 1, minWidth: 0, paddingVertical: 1.5, paddingHorizontal: wide ? 3 : 1.5, opacity: pressed ? 0.6 : 1 })}>
                  <View style={{ flex: 1, borderRadius: wide ? 9 : 7, flexDirection: 'row', alignItems: 'center', justifyContent: wide ? 'flex-start' : 'center', gap: 6, paddingHorizontal: wide ? 7 : 0, overflow: 'hidden', backgroundColor: dark ? colors.ink : due.length ? SOFT : 'transparent', borderWidth: isToday ? 1.5 : 0, borderColor: colors.ink }}>
                    <Text numeric style={{ fontSize: wide ? 13 : 12, lineHeight: 15, minWidth: wide ? 17 : undefined, textAlign: 'center', fontFamily: due.length || isToday || d.endsWith('-01') ? font.bold : font.regular, color: dark ? colors.inkText : !inTerm ? '#BDBDBA' : d < today && !isToday ? '#8A8A87' : colors.ink }}>{Number(d.slice(8))}</Text>
                    {wide && first ? <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, fontSize: 12, lineHeight: 15, fontFamily: font.semibold, color: dark ? colors.inkText : isOpen(first) ? colors.ink : colors.ash, textDecorationLine: isOpen(first) ? 'none' : 'line-through' }}>{first.title}</Text> : null}
                    {wide && due.length > 1 ? <Text style={{ fontSize: 11, fontFamily: font.semibold, color: dark ? colors.inkMuted : colors.ash }}>+{due.length - 1}</Text> : null}
                    {!wide && open.length > 1 ? <View style={{ position: 'absolute', right: 4, top: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: dark ? colors.inkText : colors.ink }} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        );
      })}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, height: 30, paddingTop: 6, paddingHorizontal: 4 }}>
        <Text variant="sub" style={{ flex: 1, fontSize: 12 }}>{wide ? 'Tap a date to zoom in' : 'Tap to zoom in'}</Text>
        {([['Due', SOFT], ['Exam or 10%+', colors.ink]] as const).map(([label, bg]) => (
          <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: bg }} />
            <Text variant="sub" style={{ fontSize: 12 }}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Tag({ item, wide, code }: { item: ItemRow; wide: boolean; code?: string | null }) {
  const done = !isOpen(item);
  const big = isBig(item) && !done;
  return (
    <View style={{ borderRadius: wide ? 8 : 5, paddingHorizontal: wide ? 8 : 2, paddingVertical: wide ? 4 : 2, backgroundColor: big ? colors.ink : SOFT, opacity: done ? 0.55 : 1 }}>
      <Text numberOfLines={1} style={{ fontSize: wide ? 12.5 : 10, lineHeight: wide ? 16 : 13, textAlign: wide ? 'left' : 'center', fontFamily: big ? font.bold : font.semibold, letterSpacing: wide ? 0 : -0.2, color: big ? colors.inkText : colors.ink, textDecorationLine: done ? 'line-through' : 'none' }}>
        {wide ? item.title : SHORT[item.type ?? ''] ?? 'Due'}
      </Text>
      {wide && code ? <Text numberOfLines={1} style={{ fontSize: 11.5, lineHeight: 15, color: big ? colors.inkMuted : colors.ash }}>{code}</Text> : null}
    </View>
  );
}

type MonthProps = { day: string; today: string; items: ItemRow[]; classById: (id: string) => ClassRow | undefined; rowHeight: number; onPick: (day: string) => void; onItem: (i: ItemRow) => void };

/** Zoomed in: one month with room for names. The picked day is outlined and its deadlines sit beside it. */
export function MonthGrid({ day, today, items, classById, rowHeight, onPick, onItem }: MonthProps) {
  const { wide } = useLayout();
  const days = byDay(items);
  const mixed = new Set(items.map((i) => i.class_id)).size > 1; // two midterms need their class next to them
  const fits = wide ? Math.max(1, Math.floor((rowHeight - 38) / (mixed ? 43 : 28))) : 2;
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row' }}>
        {DOW.map((d) => <Text key={d} style={{ flex: 1, textAlign: wide ? 'left' : 'center', paddingLeft: wide ? 9 : 0, fontSize: 11, color: colors.ash }}>{d}</Text>)}
      </View>
      {monthOf(day).weeks.map((w, r) => (
        <View key={r} style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#F0F0EE', paddingTop: 2 }}>
          {w.map((d, c) => {
            if (!d) return <View key={c} style={{ flex: 1, height: rowHeight }} />;
            const due = days.get(d) ?? [];
            const isToday = d === today;
            const shown = due.slice(0, due.length > fits ? Math.max(1, fits - 1) : fits);
            return (
              <View key={c} style={{ flex: 1, minWidth: 0, height: rowHeight, overflow: 'hidden' }}>
                <Pressable accessibilityRole="button" accessibilityLabel={spoken(d, today, due)} accessibilityState={{ selected: d === day }} onPress={() => { select(); onPick(d); }}
                  style={({ pressed }) => ({ position: 'absolute', top: 1, left: 1, right: 1, bottom: 1, borderRadius: 12, borderWidth: d === day ? 1.5 : 0, borderColor: colors.ink, backgroundColor: pressed ? colors.chip : 'transparent' })} />
                <View pointerEvents="box-none" style={{ padding: wide ? 6 : 3, gap: wide ? 4 : 2 }}>
                  <View pointerEvents="none" style={{ width: 26, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', alignSelf: wide ? 'flex-start' : 'center', backgroundColor: isToday ? colors.ink : 'transparent' }}>
                    <Text numeric style={{ fontSize: 14, lineHeight: 18, fontFamily: isToday || due.length ? font.bold : font.medium, color: isToday ? colors.inkText : d < today ? '#8A8A87' : colors.ink }}>{Number(d.slice(8))}</Text>
                  </View>
                  {shown.map((i) =>
                    wide ? (
                      <Pressable key={i.id} accessibilityRole="button" accessibilityLabel={`Change ${i.title}, ${classById(i.class_id)?.code ?? ''}`} onPress={() => { select(); onItem(i); }}><Tag item={i} wide code={mixed ? classById(i.class_id)?.code ?? classById(i.class_id)?.name : null} /></Pressable>
                    ) : (
                      <View key={i.id} pointerEvents="none"><Tag item={i} wide={false} /></View>
                    ),
                  )}
                  {due.length > shown.length ? <Text pointerEvents="none" style={{ fontSize: wide ? 12 : 10, lineHeight: 13, textAlign: wide ? 'left' : 'center', paddingLeft: wide ? 8 : 0, fontFamily: font.semibold, color: colors.ash }}>+{due.length - shown.length}{wide ? ' more' : ''}</Text> : null}
                </View>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Back out to the term, or step a month either way. */
export function ZoomBar({ onOut, onStep, canBack, canNext }: { onOut: () => void; onStep: (n: number) => void; canBack: boolean; canNext: boolean }) {
  const arrow = (n: number, label: string, on: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !on }} disabled={!on} onPress={() => { select(); onStep(n); }}
      style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.4 }}>
      <Icon name={n < 0 ? 'back' : 'chevron'} size={17} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Whole semester" onPress={() => { select(); onOut(); }} style={{ minHeight: 42, borderRadius: 21, paddingLeft: 14, paddingRight: 18, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.ink }}>
        <Icon name="minus" size={16} strokeWidth={2.4} color={colors.inkText} />
        <Text style={{ fontSize: 14, fontFamily: font.semibold, color: colors.inkText }}>Whole semester</Text>
      </Pressable>
      <View style={{ flex: 1 }} />
      {arrow(-1, 'Month before', canBack)}
      {arrow(1, 'Next month', canNext)}
    </View>
  );
}
