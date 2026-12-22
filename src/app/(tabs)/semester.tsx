import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { useAuth } from '@/features/auth/AuthProvider';
import { GhostClasses } from '@/features/semester/blank';
import { calendarUrl, googleCalendarUrl, webcalUrl } from '@/features/semester/calendarLink';
import { ConfirmItem } from '@/features/semester/ConfirmItem';
import { fmtDay } from '@/features/semester/format';
import { ItemRow } from '@/features/semester/ItemRow';
import { useMarkDone } from '@/features/semester/useMarkDone';
import { dueOn, useSemester } from '@/features/semester/useSemester';
import { weekOf } from '@/features/semester/weeks';
import { colors } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Decor, GhostRows } from '@/ui/Ghost';
import { Icon } from '@/ui/icons';
import { Ruler } from '@/ui/Ruler';
import { Rise } from '@/ui/motion';
import { Screen } from '@/ui/Screen';
import { PageSkeleton } from '@/ui/Skeleton';
import { useSnack } from '@/ui/Snack';
import { Text } from '@/ui/Text';

export default function Semester() {
  const s = useSemester();
  const { profile } = useAuth();
  const params = useLocalSearchParams<{ week?: string }>();
  const [selected, setSelected] = useState<number | null>(null);
  const snack = useSnack();
  const markDone = useMarkDone(s.setDone);

  useEffect(() => {
    if (selected !== null || !s.ruler.length) return;
    const fromParam = Number(params.week);
    setSelected(fromParam >= 1 && fromParam <= s.ruler.length ? fromParam : s.currentWeek ?? s.heaviest ?? 1);
  }, [s.ruler.length, s.currentWeek, s.heaviest, params.week, selected]);

  if (s.loading) return <Screen title="Semester"><PageSkeleton /></Screen>;
  if (s.classes.length === 0)
    return (
      <Screen title="Semester">
        <Rise>
          <Card style={{ paddingHorizontal: 10, gap: 14, borderRadius: 28 }}>
            <View style={{ paddingHorizontal: 8, gap: 4 }}>
              <Text variant="title">Every deadline, by week</Text>
              <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>One column per week. Deadlines stack up in it, so you see the heavy weeks coming.</Text>
            </View>
            <BlankRuler />
            <View style={{ flexDirection: 'row', gap: 16, paddingHorizontal: 8, flexWrap: 'wrap' }}>
              <Legend h={3} label="Assignment" />
              <Legend h={9} label="Exam or big paper" />
            </View>
            <Button label="Add a syllabus" onPress={() => router.push('/add')} style={{ marginTop: 4 }} />
          </Card>
        </Rise>
        <Rise delay={100} style={{ gap: 10 }}>
          <Text variant="title" style={{ paddingHorizontal: 4 }}>What’s due that week</Text>
          <GhostRows />
        </Rise>
        <Rise delay={180} style={{ gap: 10 }}>
          <Text variant="title" style={{ paddingHorizontal: 4 }}>Classes</Text>
          <GhostClasses />
        </Rise>
      </Screen>
    );

  const week = selected ? s.ruler[selected - 1] : null;
  const weekItems = week && s.range ? s.items.filter((i) => dueOn(i) && weekOf(dueOn(i)!, s.range!.start) === week.n) : [];
  const toConfirm = s.items.filter((i) => i.needs_confirmation);
  const tag = week ? (week.n === s.currentWeek ? 'This week' : week.n === s.heaviest ? 'Heaviest week' : null) : null;
  const token = profile?.calendar_token;

  return (
    <Screen title={s.termName ?? 'Semester'} subtitle={`${s.classes.length} ${s.classes.length === 1 ? 'class' : 'classes'}, ${s.items.length} deadlines`}>
      {s.ruler.length > 0 ? (
        <Rise>
        <Card style={{ paddingHorizontal: 10, gap: 12, borderRadius: 28 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8 }}>
            <Text variant="label">Every deadline, by week</Text>
            <Text variant="sub">Tap a week</Text>
          </View>
          <Ruler weeks={s.ruler} selected={selected} onSelect={setSelected} />
          <View style={{ flexDirection: 'row', gap: 16, paddingHorizontal: 8, flexWrap: 'wrap' }}>
            <Legend h={3} label="Assignment" />
            <Legend h={9} label="Exam or big paper" />
            <Legend h={9} label="Past" color={colors.mist} />
          </View>
        </Card>
        </Rise>
      ) : null}

      {week ? (
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 4 }}>
            <View style={{ gap: 4 }}>
              <Text variant="h2">Week {week.n}</Text>
              <Text variant="sub">Starts {fmtDay(week.start)}{weekItems.some((i) => i.status === 'done') ? `, ${weekItems.filter((i) => i.status === 'done').length} of ${weekItems.length} done` : ''}</Text>
            </View>
            {tag ? (
              <View style={{ backgroundColor: colors.ink, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 }}>
                <Text style={{ color: colors.inkText, fontSize: 12 }} variant="label">{tag}</Text>
              </View>
            ) : null}
          </View>
          {weekItems.length ? (
            <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
              {weekItems.map((i, k) => <ItemRow key={i.id} item={i} cls={s.classById(i.class_id)} first={k === 0} onDone={markDone} />)}
            </Card>
          ) : (
            <Card><Text variant="sub" style={{ fontSize: 14 }}>Nothing due this week.</Text></Card>
          )}
        </View>
      ) : null}

      {toConfirm.length > 0 ? (
        <View style={{ gap: 10 }}>
          <Text variant="title" style={{ paddingHorizontal: 4 }}>Dates to confirm</Text>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {toConfirm.map((i, k) => <ConfirmItem key={i.id} item={i} cls={s.classById(i.class_id)} onSaved={s.refresh} first={k === 0} />)}
          </Card>
        </View>
      ) : null}

      {token ? (
        <Card dark style={{ padding: 20, gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Icon name="calendar" color={colors.inkText} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: colors.inkText, fontSize: 16 }} variant="title">Put it all in your calendar</Text>
              <Text style={{ color: colors.inkMuted, fontSize: 13 }}>Google, Apple or Outlook. Updates when dates change.</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Button label="Google Calendar" variant="inverse" onPress={() => Linking.openURL(googleCalendarUrl(token))} style={{ minHeight: 44 }} />
            <Button label="Apple or Outlook" variant="inverse" onPress={() => Linking.openURL(webcalUrl(token))} style={{ minHeight: 44 }} />
            <Button
              label="Copy link"
              variant="inverse"
              onPress={async () => {
                await Clipboard.setStringAsync(calendarUrl(token));
                snack('Calendar link copied.');
              }}
              style={{ minHeight: 44 }}
            />
          </View>
        </Card>
      ) : null}

      <View style={{ gap: 10 }}>
        <Text variant="title" style={{ paddingHorizontal: 4 }}>Classes</Text>
        <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
          {s.classes.map((c, k) => (
            <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={c.code ?? c.name} onPress={() => router.push(`/class/${c.id}`)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 18, borderTopWidth: k ? 1 : 0, borderTopColor: '#ECECEA' }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="title" style={{ fontSize: 15 }}>{c.code ?? c.name}</Text>
                {c.code ? <Text variant="sub">{c.name}</Text> : null}
              </View>
              <Text variant="sub">{left(s.items.filter((i) => i.class_id === c.id))}</Text>
              <Icon name="chevron" size={16} color={colors.ash} />
            </Pressable>
          ))}
        </Card>
      </View>
    </Screen>
  );
}

/** The ruler with its weeks numbered and nothing on them. */
function BlankRuler() {
  return (
    <Decor style={{ flexDirection: 'row', gap: 3 }}>
      {Array.from({ length: 16 }, (_, i) => (
        <View key={i} style={{ flex: 1, minWidth: 0, gap: 8, paddingHorizontal: 1 }}>
          <View style={{ height: 96, borderRadius: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.mist }} />
          <Text numeric style={{ textAlign: 'center', fontSize: 10, color: colors.ash }}>{i + 1}</Text>
        </View>
      ))}
    </Decor>
  );
}

const left = (items: { status: string }[]) => {
  const n = items.filter((i) => i.status === 'open').length;
  return !items.length ? '' : n ? `${n} left` : 'All done';
};

function Legend({ h, label, color = colors.ink }: { h: number; label: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 14, height: h, borderRadius: 1.5, backgroundColor: color }} />
      <Text variant="sub" style={{ fontSize: 12 }}>{label}</Text>
    </View>
  );
}
