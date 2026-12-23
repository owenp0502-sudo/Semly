import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useAuth } from '@/features/auth/AuthProvider';
import { AskBar } from '@/features/ask/AskBar';
import { BlankHero } from '@/features/semester/blank';
import { dueHeadline, fmtDay } from '@/features/semester/format';
import { ItemRow } from '@/features/semester/ItemRow';
import { MonthCalendar } from '@/features/semester/MonthCalendar';
import { NextUpHero } from '@/features/semester/NextUpHero';
import { daysBefore } from '@/features/semester/relative';
import { Suggestions } from '@/features/semester/Suggestions';
import { useMarkDone } from '@/features/semester/useMarkDone';
import { dueOn, useSemester } from '@/features/semester/useSemester';
import { weekOf } from '@/features/semester/weeks';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { GhostRows } from '@/ui/Ghost';
import { Icon } from '@/ui/icons';
import { Pressy, Rise } from '@/ui/motion';
import { Screen } from '@/ui/Screen';
import { PageSkeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { useLayout } from '@/ui/useLayout';

// Read on every render: an app left open on a home screen lives past midnight
const todayLabel = () => new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

function AddButton() {
  return (
    <Pressy
      accessibilityRole="button"
      accessibilityLabel="Add to Semly"
      onPress={() => router.push('/add')}
      style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name="plus" color={colors.inkText} strokeWidth={2} />
    </Pressy>
  );
}

export default function Today() {
  const s = useSemester();
  const { profile } = useAuth();
  const { wide } = useLayout();
  const markDone = useMarkDone(s.setDone);

  if (s.loading) {
    return (
      <Screen title="Today" subtitle={todayLabel()}>
        <PageSkeleton />
      </Screen>
    );
  }

  if (s.classes.length === 0) {
    return (
      <Screen title={profile?.name ? `Let’s build your semester, ${profile.name}.` : 'Let’s build your semester.'} subtitle={todayLabel()} right={<AddButton />}>
        <Rise>
          <BlankHero ruler title="Your next deadline goes here" body="Add a syllabus and Semly fills in every deadline, grade weight and rule." action="Add a syllabus" onAction={() => router.push('/add')} />
        </Rise>
        <Rise delay={100} style={wide ? { flexDirection: 'row', gap: 20, alignItems: 'flex-start' } : { gap: 22 }}>
          <View style={wide ? { width: 420 } : undefined}>
            <MonthCalendar today={s.today} items={[]} blankNote="Each deadline gets marked on its day." />
          </View>
          <View style={wide ? { flex: 1, gap: 10 } : { gap: 10 }}>
            <Text variant="title" style={{ paddingHorizontal: 4 }}>Coming up</Text>
            <GhostRows />
          </View>
        </Rise>
      </Screen>
    );
  }

  const open = s.items.filter((i) => i.status === 'open');
  const thisWeek = s.range && s.currentWeek ? open.filter((i) => dueOn(i) && weekOf(dueOn(i)!, s.range!.start) === s.currentWeek) : [];
  const upcoming = open.filter((i) => dueOn(i) && dueOn(i)! >= s.today).slice(0, 5);
  const late = open.filter((i) => dueOn(i) && dueOn(i)! < s.today && dueOn(i)! >= daysBefore(s.today, 14)).reverse();
  const toConfirm = s.items.filter((i) => i.needs_confirmation);
  const heavy = s.heaviest && s.currentWeek && s.heaviest >= s.currentWeek ? s.ruler[s.heaviest - 1] : null;
  const heavyItems = heavy && s.range ? open.filter((i) => dueOn(i) && weekOf(dueOn(i)!, s.range!.start) === heavy.n && (i.weight ?? 0) >= 10) : [];

  return (
    <Screen title={dueHeadline(thisWeek.length)} subtitle={todayLabel()} right={<AddButton />}>
      <Rise>
        <NextUpHero item={upcoming[0] ?? null} cls={upcoming[0] ? s.classById(upcoming[0].class_id) : undefined} today={s.today} ruler={s.ruler} currentWeek={s.currentWeek} onDone={markDone} />
      </Rise>

      <AskBar />

      <Suggestions items={s.items} suggestions={s.suggestions} onDone={s.refresh} />

      {toConfirm.length > 0 ? (
        <Pressable accessibilityRole="button" onPress={() => router.push('/semester')} style={{ borderWidth: 1.5, borderColor: colors.ink, borderRadius: 22, padding: 18, gap: 4 }}>
          <Text variant="title" style={{ fontSize: 16 }}>Confirm {toConfirm.length} {toConfirm.length === 1 ? 'date' : 'dates'}</Text>
          <Text variant="sub" style={{ fontSize: 14 }}>The syllabus didn’t give an exact date. Tap to set it.</Text>
        </Pressable>
      ) : null}

      <Rise delay={120} style={wide ? { flexDirection: 'row', gap: 20, alignItems: 'flex-start' } : { gap: 22 }}>
        <View style={wide ? { width: 420 } : undefined}>
          <MonthCalendar today={s.today} items={s.items} classById={s.classById} onDone={markDone} />
        </View>
        {upcoming.length > 1 ? (
          <View style={wide ? { flex: 1, minWidth: 0, gap: 10 } : { gap: 10 }}>
            <Text variant="title" style={{ paddingHorizontal: 4 }}>After that</Text>
            <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
              {upcoming.slice(1).map((i, k) => <ItemRow key={i.id} item={i} cls={s.classById(i.class_id)} first={k === 0} onDone={markDone} />)}
            </Card>
          </View>
        ) : null}
      </Rise>

      {late.length ? (
        <Rise delay={160} style={{ gap: 10 }}>
          <View style={{ gap: 3, paddingHorizontal: 4 }}>
            <Text variant="title">Did you finish these?</Text>
            <Text variant="sub" style={{ fontSize: 14 }}>They were due in the last two weeks. Check off what’s done.</Text>
          </View>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {late.slice(0, 5).map((i, k) => <ItemRow key={i.id} item={i} cls={s.classById(i.class_id)} first={k === 0} onDone={markDone} />)}
          </Card>
        </Rise>
      ) : null}

      {heavy && heavy.marks.length > 2 ? (
        <Card dark style={{ padding: 20, gap: 14 }}>
          <Text style={{ color: colors.inkText, fontSize: 20, lineHeight: 24, fontFamily: font.semibold, letterSpacing: -0.4 }}>
            Week {heavy.n} has {heavy.marks.length} deadlines{heavyItems.length ? `, including ${[...new Set(heavyItems.map((i) => i.title.toLowerCase()))].slice(0, 2).join(' and ')}` : ''}.
          </Text>
          <Text style={{ color: colors.inkMuted, fontSize: 14 }}>It starts {fmtDay(heavy.start)}. Getting ahead the week before makes it easier.</Text>
          <Button label={`See week ${heavy.n}`} variant="inverse" onPress={() => router.push({ pathname: '/semester', params: { week: String(heavy.n) } })} style={{ alignSelf: 'flex-start' }} />
        </Card>
      ) : null}

      <Rise delay={240} style={{ gap: 10 }}>
        <Text variant="title" style={{ paddingHorizontal: 4 }}>Your classes</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {s.classes.map((c) => (
            <Pressy key={c.id} accessibilityRole="button" accessibilityLabel={c.code ?? c.name} onPress={() => router.push(`/class/${c.id}`)}>
              <Card style={{ width: 160, minHeight: 110, justifyContent: 'space-between', gap: 10 }}>
                <Text style={{ fontFamily: font.bold, fontSize: 20, letterSpacing: -0.6 }}>{c.code ?? c.name}</Text>
                <Text variant="sub" numberOfLines={2}>{c.code ? c.name : ' '}</Text>
              </Card>
            </Pressy>
          ))}
        </ScrollView>
      </Rise>
    </Screen>
  );
}
