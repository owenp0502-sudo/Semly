import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AI_NAME } from '@/features/ask/ai';
import { SemMark } from '@/features/ask/SemMark';
import { useAuth } from '@/features/auth/AuthProvider';
import { calendarUrl, googleCalendarUrl, webcalUrl } from '@/features/semester/calendarLink';
import { ConfirmItem } from '@/features/semester/ConfirmItem';
import { DayPanel } from '@/features/semester/DayPanel';
import { fitRow, monthOf, shiftMonth, termWeeks } from '@/features/semester/month';
import { byDay, MonthGrid, TermGrid, Zoom, ZoomBar } from '@/features/semester/SemesterCalendar';
import { Suggestions } from '@/features/semester/Suggestions';
import { useItemEditor } from '@/features/semester/useItemEditor';
import { useMarkDone } from '@/features/semester/useMarkDone';
import { dueOn, useSemester } from '@/features/semester/useSemester';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { select } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { Pressy } from '@/ui/motion';
import { Screen } from '@/ui/Screen';
import { Sheet } from '@/ui/Sheet';
import { PageSkeleton } from '@/ui/Skeleton';
import { useSnack } from '@/ui/Snack';
import { Text } from '@/ui/Text';
import { TopAction, UploadButton } from '@/ui/TopAction';
import { useLayout } from '@/ui/useLayout';

type Zoomed = { day: string; from: { x: number; y: number } };

/** The whole semester on one screen. Tap a date to zoom in, tap a deadline to change it. */
export default function Semester() {
  const s = useSemester();
  const { profile } = useAuth();
  const snack = useSnack();
  const { wide } = useLayout();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ news?: string }>();
  const markDone = useMarkDone(s.setDone);
  const editor = useItemEditor({ items: s.items, classes: s.classes, classById: s.classById, refresh: s.refresh });
  const [only, setOnly] = useState<string | null>(null);
  const [zoom, setZoom] = useState<Zoomed | null>(null);
  const [left, setLeft] = useState<Zoomed['from'] | null>(null); // where the last zoom came from, to settle back into
  const [undated, setUndated] = useState(false);

  // Sent here by Sem with something a professor changed
  const told = useRef<string | null>(null);
  const loaded = !s.loading && s.classes.length > 0;
  useEffect(() => {
    if (!loaded || params.news === undefined || told.current === params.news) return;
    told.current = params.news;
    editor.news(params.news);
    router.setParams({ news: undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, params.news]);

  if (s.loading) return <Screen title="Semester"><PageSkeleton /></Screen>;

  const empty = s.classes.length === 0;
  const picked = only && s.classById(only) ? only : null;
  const items = picked ? s.items.filter((i) => i.class_id === picked) : s.items;
  const toConfirm = s.items.filter((i) => i.needs_confirmation);
  const dates = s.items.map(dueOn).filter(Boolean) as string[];
  // A deadline moved past the end of term still has a week to sit in
  const start = [s.range?.start ?? s.today, ...dates].sort()[0];
  const end = [s.range?.end ?? shiftMonth(s.today, 4), ...dates].sort().reverse()[0];
  const token = profile?.calendar_token;
  const pills = !empty && (s.classes.length > 1 || toConfirm.length > 0);

  // What's left of the screen once the title, buttons, weekday names, legend and tab bar have their space
  const around = (wide ? 40 + 50 + 24 : 14 + 48 + 28 + 36 + 104) + insets.top + insets.bottom + 22 + (pills ? 42 + 16 : 0) + (empty ? 118 : 0) + (wide ? 24 : 16) + 52;
  const row = fitRow(height - around, termWeeks(start, end).length, 20, wide ? 46 : 44);

  if (empty)
    return (
      <Screen title="Semester" right={<UploadButton />}>
        <View style={{ gap: 6, paddingHorizontal: 4, minHeight: 80 }}>
          <Text style={{ fontSize: 16, lineHeight: 23, maxWidth: 560 }}>Your whole semester fits here, on one screen. Upload a syllabus and every deadline lands on its day.</Text>
        </View>
        <View style={{ backgroundColor: colors.surface, borderRadius: 28, paddingVertical: wide ? 12 : 8, paddingHorizontal: wide ? 14 : 8 }}>
          <TermGrid start={s.today} end={shiftMonth(s.today, 4)} today={s.today} items={[]} classById={s.classById} rowHeight={row} onPick={() => router.push('/add')} />
        </View>
      </Screen>
    );

  const month = zoom ? monthOf(zoom.day) : null;
  const monthRow = month ? fitRow(height - around - (pills ? 14 : 72), month.weeks.length, wide ? 78 : 66, wide ? 128 : 66) : 0;
  const step = (n: number) => {
    const first = shiftMonth(zoom!.day, n);
    // Land on something: today if it's in that month, else the first deadline, else the 1st
    const inMonth = [...byDay(items).keys()].filter((d) => d.slice(0, 7) === first.slice(0, 7)).sort();
    setZoom({ day: s.today.slice(0, 7) === first.slice(0, 7) ? s.today : inMonth[0] ?? first, from: { x: n > 0 ? 100 : 0, y: 50 } });
  };

  return (
    <Screen title={month ? month.label : s.termName ?? 'Semester'} right={<TopAction icon="edit" label="Edit dates" onPress={() => editor.news()} />}>
      <View style={{ gap: 16 }}>
        {zoom ? (
          <ZoomBar onOut={() => { setLeft(zoom.from); setZoom(null); }} onStep={step} canBack={shiftMonth(zoom.day, 0) > shiftMonth(start, 0)} canNext={shiftMonth(zoom.day, 0) < shiftMonth(end, 0)} />
        ) : pills ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>
            {toConfirm.length ? (
              <Pressable accessibilityRole="button" onPress={() => { select(); setUndated(true); }} style={{ minHeight: 42, borderRadius: 21, paddingHorizontal: 16, justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.ink }}>
                <Text style={{ fontSize: 14, fontFamily: font.semibold }}>{toConfirm.length === 1 ? '1 date to set' : `${toConfirm.length} dates to set`}</Text>
              </Pressable>
            ) : null}
            {s.classes.length > 1 ? [{ id: null as string | null, name: 'All classes' }, ...s.classes.map((c) => ({ id: c.id as string | null, name: c.code ?? c.name }))].map((c) => {
              const on = picked === c.id;
              return (
                <Pressable key={c.id ?? 'all'} accessibilityRole="radio" accessibilityLabel={c.name} accessibilityState={{ checked: on }} onPress={() => { select(); setOnly(c.id); }}
                  style={{ minHeight: 42, borderRadius: 21, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? colors.ink : colors.surface }}>
                  <Text style={{ fontSize: 14, fontFamily: font.semibold, color: on ? colors.inkText : colors.ink }}>{c.name}</Text>
                </Pressable>
              );
            }) : null}
          </ScrollView>
        ) : null}

        {zoom ? (
          <Zoom key={zoom.day.slice(0, 7)} from={zoom.from}>
            <View style={wide ? { flexDirection: 'row', gap: 16, alignItems: 'flex-start' } : { gap: 14 }}>
              <View style={{ flex: wide ? 2.4 : undefined, minWidth: 0, backgroundColor: colors.surface, borderRadius: 28, paddingVertical: 14, paddingHorizontal: wide ? 14 : 6 }}>
                <MonthGrid day={zoom.day} today={s.today} items={items} classById={s.classById} rowHeight={monthRow} onPick={(day) => setZoom({ ...zoom, day })} onItem={editor.edit} />
              </View>
              <View style={{ flex: wide ? 1 : undefined, minWidth: 0 }}>
                <DayPanel day={zoom.day} items={byDay(items).get(zoom.day) ?? []} classById={s.classById} onDone={markDone} onEdit={editor.edit} onAdd={() => editor.add(zoom.day)} />
              </View>
            </View>
          </Zoom>
        ) : (
          <Zoom key="term" out={!!left} from={left ?? undefined}>
            <View style={{ backgroundColor: colors.surface, borderRadius: 28, paddingVertical: wide ? 12 : 8, paddingHorizontal: wide ? 14 : 8 }}>
              <TermGrid start={start} end={end} today={s.today} items={items} classById={s.classById} rowHeight={row} onPick={(day, from) => setZoom({ day, from })} />
            </View>
          </Zoom>
        )}
      </View>

      <Suggestions items={s.items} suggestions={s.suggestions} onDone={s.refresh} />

      <Pressy scaleTo={0.985} accessibilityRole="button" accessibilityLabel="Tell Sem what changed" onPress={() => editor.news()}
        style={{ minHeight: 72, borderRadius: 28, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingLeft: 16, paddingRight: 18 }}>
        <SemMark size={40} />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <Text style={{ fontSize: 16, fontFamily: font.semibold, letterSpacing: -0.2 }}>Did a date change?</Text>
          <Text variant="sub" style={{ fontSize: 14, lineHeight: 19 }}>Tell {AI_NAME} and it fixes the calendar.</Text>
        </View>
        <Icon name="chevron" size={16} color={colors.ash} />
      </Pressy>

      {token ? (
        <Card dark style={{ padding: 20, gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Icon name="calendar" color={colors.inkText} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: colors.inkText, fontSize: 16 }} variant="title">Put it all in your own calendar</Text>
              <Text style={{ color: colors.inkMuted, fontSize: 13 }}>Google, Apple or Outlook. Updates when dates change.</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Button label="Google Calendar" variant="inverse" onPress={() => Linking.openURL(googleCalendarUrl(token))} style={{ minHeight: 44 }} />
            <Button label="Apple or Outlook" variant="inverse" onPress={() => Linking.openURL(webcalUrl(token))} style={{ minHeight: 44 }} />
            <Button label="Copy link" variant="inverse" onPress={async () => { await Clipboard.setStringAsync(calendarUrl(token)); snack('Calendar link copied.'); }} style={{ minHeight: 44 }} />
          </View>
        </Card>
      ) : null}
      {editor.sheet}
      {undated && toConfirm.length ? (
        <Sheet title={toConfirm.length === 1 ? 'One date to set' : `${toConfirm.length} dates to set`} sub="The syllabus didn’t give an exact day for these." onClose={() => setUndated(false)}>
          <View style={{ marginHorizontal: -18 }}>
            {toConfirm.map((i, k) => <ConfirmItem key={i.id} item={i} cls={s.classById(i.class_id)} onSaved={s.refresh} first={k === 0} />)}
          </View>
        </Sheet>
      ) : null}
    </Screen>
  );
}
