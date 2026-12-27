import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { AI_NAME } from '@/features/ask/ai';
import { SemMark } from '@/features/ask/SemMark';
import { useAuth } from '@/features/auth/AuthProvider';
import { calendarUrl, googleCalendarUrl, webcalUrl } from '@/features/semester/calendarLink';
import { ConfirmItem } from '@/features/semester/ConfirmItem';
import { shiftMonth } from '@/features/semester/month';
import { SemesterCalendar } from '@/features/semester/SemesterCalendar';
import { Suggestions } from '@/features/semester/Suggestions';
import { useItemEditor } from '@/features/semester/useItemEditor';
import { useMarkDone } from '@/features/semester/useMarkDone';
import { dueOn, useSemester } from '@/features/semester/useSemester';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { select } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { Pressy, Rise } from '@/ui/motion';
import { Screen } from '@/ui/Screen';
import { PageSkeleton } from '@/ui/Skeleton';
import { useSnack } from '@/ui/Snack';
import { Text } from '@/ui/Text';

/** The whole semester on one calendar. Tap anything to change it. */
export default function Semester() {
  const s = useSemester();
  const { profile } = useAuth();
  const snack = useSnack();
  const markDone = useMarkDone(s.setDone);
  const editor = useItemEditor({ items: s.items, classes: s.classes, classById: s.classById, onDone: markDone, refresh: s.refresh });
  const [allUndated, setAllUndated] = useState(false);
  const [only, setOnly] = useState<string | null>(null);

  if (s.loading) return <Screen title="Semester"><PageSkeleton /></Screen>;

  if (s.classes.length === 0)
    return (
      <Screen title="Semester">
        <Card style={{ borderRadius: 28, padding: 22, gap: 14 }}>
          <Text style={{ fontSize: 16, lineHeight: 23, maxWidth: 560 }}>Your whole semester goes on this calendar. Add a syllabus and every deadline lands on its day, ready to tap and change.</Text>
          <Button label="Add a syllabus" onPress={() => router.push('/add')} style={{ alignSelf: 'flex-start' }} />
        </Card>
        <Rise delay={80}>
          <SemesterCalendar start={s.today} end={shiftMonth(s.today, 3)} today={s.today} items={[]} classById={s.classById} onDay={() => router.push('/add')} onItem={() => {}} />
        </Rise>
      </Screen>
    );

  const picked = only && s.classById(only) ? only : null;
  const items = picked ? s.items.filter((i) => i.class_id === picked) : s.items;
  const toConfirm = s.items.filter((i) => i.needs_confirmation);
  const dates = s.items.map(dueOn).filter(Boolean) as string[];
  // A deadline moved past the end of term still has a month to sit in
  const start = [s.range?.start ?? s.today, ...dates].sort()[0];
  const end = [s.range?.end ?? shiftMonth(s.today, 3), ...dates].sort().reverse()[0];
  const token = profile?.calendar_token;

  const add = (
    <Pressy accessibilityRole="button" accessibilityLabel="Add a deadline" onPress={editor.add}
      style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="plus" color={colors.inkText} strokeWidth={2} />
    </Pressy>
  );

  return (
    <Screen title={s.termName ?? 'Semester'} subtitle={`${s.classes.length} ${s.classes.length === 1 ? 'class' : 'classes'}, ${s.items.length} ${s.items.length === 1 ? 'deadline' : 'deadlines'}`} right={add}>
      <Pressy scaleTo={0.985} accessibilityRole="button" accessibilityLabel="Tell Sem what changed" onPress={editor.news}
        style={{ minHeight: 72, borderRadius: 28, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingLeft: 16, paddingRight: 18 }}>
        <SemMark size={40} />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <Text style={{ fontSize: 16, fontFamily: font.semibold, letterSpacing: -0.2 }}>Did a date change?</Text>
          <Text variant="sub" style={{ fontSize: 14, lineHeight: 19 }}>Tell {AI_NAME} and it fixes the calendar.</Text>
        </View>
        <Icon name="chevron" size={16} color={colors.ash} />
      </Pressy>

      <Suggestions items={s.items} suggestions={s.suggestions} onDone={s.refresh} />

      {toConfirm.length > 0 ? (
        <View style={{ gap: 10 }}>
          <Text variant="title" style={{ paddingHorizontal: 4 }}>{toConfirm.length === 1 ? 'One date to set' : `${toConfirm.length} dates to set`}</Text>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {(allUndated ? toConfirm : toConfirm.slice(0, 2)).map((i, k) => <ConfirmItem key={i.id} item={i} cls={s.classById(i.class_id)} onSaved={s.refresh} first={k === 0} />)}
          </Card>
          {!allUndated && toConfirm.length > 2 ? <Button label={`Show ${toConfirm.length - 2} more`} variant="ghost" onPress={() => setAllUndated(true)} style={{ minHeight: 44 }} /> : null}
        </View>
      ) : null}

      {s.classes.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: -8 }} contentContainerStyle={{ gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel="Show">
          {[{ id: null as string | null, name: 'All classes' }, ...s.classes.map((c) => ({ id: c.id as string | null, name: c.code ?? c.name }))].map((c) => {
            const on = picked === c.id;
            return (
              <Pressable key={c.id ?? 'all'} accessibilityRole="radio" accessibilityLabel={c.name} accessibilityState={{ checked: on }} onPress={() => { select(); setOnly(c.id); }}
                style={{ minHeight: 42, borderRadius: 21, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? colors.ink : colors.surface }}>
                <Text style={{ fontSize: 14, fontFamily: font.semibold, color: on ? colors.inkText : colors.ink }}>{c.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <Rise>
        <SemesterCalendar start={start} end={end} today={s.today} items={items} classById={s.classById} onDay={editor.day} onItem={editor.edit} />
      </Rise>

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
    </Screen>
  );
}
