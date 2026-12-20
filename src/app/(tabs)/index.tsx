import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { useAuth } from '@/features/auth/AuthProvider';
import { dueHeadline, fmtDay } from '@/features/semester/format';
import { ItemRow } from '@/features/semester/ItemRow';
import { Suggestions } from '@/features/semester/Suggestions';
import { dueOn, useSemester } from '@/features/semester/useSemester';
import { weekOf } from '@/features/semester/weeks';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { EmptyState } from '@/ui/EmptyState';
import { Icon } from '@/ui/icons';
import { Ruler } from '@/ui/Ruler';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

const todayLabel = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

function AddButton() {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Settings"
      onPress={() => router.push('/settings')}
      style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name="settings" />
    </Pressable>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Add to Semly"
      onPress={() => router.push('/add')}
      style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name="plus" color={colors.inkText} strokeWidth={2} />
    </Pressable>
    </View>
  );
}

export default function Today() {
  const s = useSemester();
  const { profile } = useAuth();

  if (s.loading) {
    return (
      <Screen title="Today" subtitle={todayLabel}>
        <ActivityIndicator color={colors.ink} />
      </Screen>
    );
  }

  if (s.classes.length === 0) {
    return (
      <Screen title={profile?.name ? `Let’s build your semester, ${profile.name}.` : 'Let’s build your semester.'} subtitle={todayLabel} right={<AddButton />}>
        <EmptyState
          title="Add your first syllabus"
          body="Snap a photo, upload a file or paste the text. Semly pulls out every deadline, grade weight and policy."
          actionLabel="Add a syllabus"
          onAction={() => router.push('/add')}
        />
      </Screen>
    );
  }

  const open = s.items.filter((i) => i.status === 'open');
  const thisWeek = s.range && s.currentWeek ? open.filter((i) => dueOn(i) && weekOf(dueOn(i)!, s.range!.start) === s.currentWeek) : [];
  const upcoming = open.filter((i) => dueOn(i) && dueOn(i)! >= s.today).slice(0, 4);
  const toConfirm = s.items.filter((i) => i.needs_confirmation);
  const heavy = s.heaviest && s.currentWeek && s.heaviest >= s.currentWeek ? s.ruler[s.heaviest - 1] : null;
  const heavyItems = heavy && s.range ? open.filter((i) => dueOn(i) && weekOf(dueOn(i)!, s.range!.start) === heavy.n && (i.weight ?? 0) >= 10) : [];

  return (
    <Screen title={dueHeadline(thisWeek.length)} subtitle={todayLabel} right={<AddButton />}>
      {s.ruler.length > 0 ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Open your semester" onPress={() => router.push('/semester')}>
          <Card style={{ paddingHorizontal: 12, gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 }}>
              <Text variant="label">{s.currentWeek ? `Week ${s.currentWeek} of ${s.ruler.length}` : `${s.ruler.length} weeks`}</Text>
              {s.heaviest ? <Text variant="sub">Heaviest: week {s.heaviest}</Text> : null}
            </View>
            <Ruler weeks={s.ruler} selected={null} onSelect={() => router.push('/semester')} height={64} />
          </Card>
        </Pressable>
      ) : null}

      <Suggestions items={s.items} suggestions={s.suggestions} onDone={s.refresh} />

      {toConfirm.length > 0 ? (
        <Pressable accessibilityRole="button" onPress={() => router.push('/semester')} style={{ borderWidth: 1.5, borderColor: colors.ink, borderRadius: 22, padding: 18, gap: 4 }}>
          <Text variant="title" style={{ fontSize: 16 }}>Confirm {toConfirm.length} {toConfirm.length === 1 ? 'date' : 'dates'}</Text>
          <Text variant="sub" style={{ fontSize: 14 }}>The syllabus didn’t give an exact date. Tap to set it.</Text>
        </Pressable>
      ) : null}

      {upcoming.length > 0 ? (
        <View style={{ gap: 10 }}>
          <Text variant="label" style={{ paddingHorizontal: 4 }}>Next up</Text>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {upcoming.map((i, k) => <ItemRow key={i.id} item={i} cls={s.classById(i.class_id)} first={k === 0} />)}
          </Card>
        </View>
      ) : null}

      {heavy && heavy.marks.length > 2 ? (
        <Card dark style={{ padding: 20, gap: 14 }}>
          <Text style={{ color: colors.inkText, fontSize: 20, lineHeight: 24, fontFamily: font.semibold, letterSpacing: -0.4 }}>
            Week {heavy.n} has {heavy.marks.length} deadlines{heavyItems.length ? `, including ${heavyItems.slice(0, 2).map((i) => i.title.toLowerCase()).join(' and ')}` : ''}.
          </Text>
          <Text style={{ color: colors.inkMuted, fontSize: 14 }}>It starts {fmtDay(heavy.start)}. Getting ahead the week before makes it easier.</Text>
          <Button label={`See week ${heavy.n}`} variant="inverse" onPress={() => router.push({ pathname: '/semester', params: { week: String(heavy.n) } })} style={{ alignSelf: 'flex-start' }} />
        </Card>
      ) : null}

      <View style={{ gap: 10 }}>
        <Text variant="label" style={{ paddingHorizontal: 4 }}>Your classes</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {s.classes.map((c) => (
            <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={c.code ?? c.name} onPress={() => router.push(`/class/${c.id}`)}>
              <Card style={{ width: 150, gap: 4 }}>
                <Text variant="title" style={{ fontSize: 15 }}>{c.code ?? c.name}</Text>
                <Text variant="sub" numberOfLines={2}>{c.code ? c.name : ' '}</Text>
              </Card>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </Screen>
  );
}
