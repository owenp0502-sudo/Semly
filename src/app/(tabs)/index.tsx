import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { AskBar } from '@/features/ask/AskBar';
import { useAuth } from '@/features/auth/AuthProvider';
import { DayCard } from '@/features/home/DayCard';
import { daysUntil, headsUp, homeHeadline, recommend, whenWord, type Rec } from '@/features/home/plan';
import { ItemRow } from '@/features/semester/ItemRow';
import { daysBefore } from '@/features/semester/relative';
import { Suggestions } from '@/features/semester/Suggestions';
import { useItemEditor } from '@/features/semester/useItemEditor';
import { useMarkDone } from '@/features/semester/useMarkDone';
import { dueOn, useSemester, type ClassRow, type ItemRow as Item } from '@/features/semester/useSemester';
import { KINDS } from '@/features/vault/Coverage';
import { useVault } from '@/features/vault/useVault';
import { readCache, writeCache } from '@/lib/screenCache';
import { supabase } from '@/lib/supabase';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { GhostRows } from '@/ui/Ghost';
import { Icon } from '@/ui/icons';
import { Pressy, Rise } from '@/ui/motion';
import { Screen } from '@/ui/Screen';
import { PageSkeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { UploadButton } from '@/ui/TopAction';
import { useLayout } from '@/ui/useLayout';

// Read on every render: an app left open on a home screen lives past midnight
const todayLabel = () => new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

type Guide = { file_id: string; title: string; created_at: string };

/** Something that matters soon, with the day it lands as the loudest part. */
function SoonRow({ item, cls, today, first, onPress }: { item: Item; cls?: ClassRow; today: string; first: boolean; onPress: () => void }) {
  const due = dueOn(item)!;
  const n = daysUntil(due, today);
  const word = whenWord(due, today);
  const near = n <= 6;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${item.title}, ${word}`} onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, paddingVertical: 12, paddingHorizontal: 18, borderTopWidth: first ? 0 : 1, borderTopColor: '#ECECEA' }}>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text numberOfLines={2} style={{ fontSize: 17, lineHeight: 22, fontFamily: font.semibold, letterSpacing: -0.3 }}>{item.title}</Text>
        <Text variant="sub" style={{ fontSize: 14 }}>{[cls?.code ?? cls?.name, item.weight ? `${item.weight}% of the grade` : null].filter(Boolean).join(', ')}</Text>
      </View>
      <View style={{ minHeight: 32, borderRadius: 16, paddingHorizontal: 13, justifyContent: 'center', backgroundColor: near ? colors.ink : colors.chip }}>
        <Text style={{ fontSize: 14, fontFamily: font.semibold, color: near ? colors.inkText : colors.ink }}>{word[0].toUpperCase() + word.slice(1)}</Text>
      </View>
    </Pressable>
  );
}

function RecRow({ rec, first }: { rec: Rec; first: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={rec.title} onPress={() => router.push(rec.to as never)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 15, paddingHorizontal: 16, borderTopWidth: first ? 0 : 1, borderTopColor: '#ECECEA' }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' }}><Icon name={rec.icon} size={18} /></View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={{ fontSize: 16, lineHeight: 21, fontFamily: font.semibold, letterSpacing: -0.2 }}>{rec.title}</Text>
        <Text variant="sub" style={{ fontSize: 14, lineHeight: 19 }}>{rec.why}</Text>
      </View>
      <Icon name="chevron" size={16} color={colors.ash} />
    </Pressable>
  );
}

export default function Home() {
  const s = useSemester();
  const v = useVault();
  const { profile } = useAuth();
  const { wide } = useLayout();
  const markDone = useMarkDone(s.setDone);
  const editor = useItemEditor({ items: s.items, classes: s.classes, classById: s.classById, refresh: s.refresh });
  const [guides, setGuides] = useState<Guide[] | null>(readCache<Guide[]>('guides') ?? null);

  useFocusEffect(
    useCallback(() => {
      supabase.from('note_versions').select('file_id, title, created_at').order('created_at', { ascending: false }).then(({ data, error }) => {
        const next = error ? readCache<Guide[]>('guides') ?? [] : (data as Guide[]) ?? [];
        writeCache('guides', next);
        setGuides(next);
      });
    }, []),
  );

  if (s.loading) return <Screen title="Home" subtitle={todayLabel()} right={<UploadButton />}><PageSkeleton /></Screen>;

  const columns = wide ? ({ flexDirection: 'row', gap: 20, alignItems: 'flex-start' } as const) : { gap: 22 };
  const column = wide ? { flex: 1, minWidth: 0, gap: 10 } : { gap: 10 };

  if (s.classes.length === 0) {
    return (
      <Screen title={profile?.name ? `Let’s set up your semester, ${profile.name}.` : 'Let’s set up your semester.'} subtitle={todayLabel()}>
        <Rise>
          <DayCard today={s.today} items={[]}>
            <View style={{ gap: 16, paddingHorizontal: 6, paddingBottom: 6 }}>
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 24, lineHeight: 28, fontFamily: font.bold, letterSpacing: -0.8, color: colors.inkText }}>Give Semly your classes</Text>
                <Text style={{ fontSize: 15, lineHeight: 21, color: colors.inkMuted }}>A syllabus fills in every deadline. Slides, notes and old quizzes let Sem answer questions, build study guides and quiz you.</Text>
              </View>
              <Button label="Upload something" variant="inverse" onPress={() => router.push('/add')} style={{ alignSelf: 'flex-start' }} />
            </View>
          </DayCard>
        </Rise>
        <Rise delay={80} style={{ gap: 10 }}>
          <Text variant="title" style={{ paddingHorizontal: 4 }}>What each thing you upload gets you</Text>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {KINDS.map((k, n) => (
              <Pressable key={k.key} accessibilityRole="button" accessibilityLabel={`Upload ${k.label.toLowerCase()}`} onPress={() => router.push('/add')}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 15, paddingHorizontal: 16, borderTopWidth: n ? 1 : 0, borderTopColor: '#ECECEA' }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' }}><Icon name={k.icon} size={18} /></View>
                <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                  <Text style={{ fontSize: 16, lineHeight: 21, fontFamily: font.semibold, letterSpacing: -0.2 }}>{k.label}</Text>
                  <Text variant="sub" style={{ fontSize: 14, lineHeight: 19 }}>{k.gets}</Text>
                </View>
                <Icon name="chevron" size={16} color={colors.ash} />
              </Pressable>
            ))}
          </Card>
        </Rise>
        <Rise delay={100} style={columns}>
          <View style={column}>
            <View style={{ gap: 3, paddingHorizontal: 4 }}>
              <Text variant="title">Coming up</Text>
              <Text variant="sub" style={{ fontSize: 14 }}>Exams, quizzes and big papers, before they sneak up.</Text>
            </View>
            <GhostRows count={2} />
          </View>
          <View style={column}>
            <View style={{ gap: 3, paddingHorizontal: 4 }}>
              <Text variant="title">What to do next</Text>
              <Text variant="sub" style={{ fontSize: 14 }}>What to start, study or finish, and why.</Text>
            </View>
            <GhostRows count={2} />
          </View>
        </Rise>
      </Screen>
    );
  }

  const soon = headsUp(s.items, s.today);
  // Wait for files and guides, so a suggestion never flips a moment after it shows
  const recs = v.loading || !guides ? [] : recommend({ items: s.items, classes: s.classes, files: v.files, guides, today: s.today });
  const late = s.items.filter((i) => i.status === 'open' && dueOn(i) && dueOn(i)! < s.today && dueOn(i)! >= daysBefore(s.today, 14)).reverse();

  return (
    <Screen title={homeHeadline(s.items, s.today)} subtitle={todayLabel()} right={<UploadButton />}>
      <Rise>
        <DayCard today={s.today} items={s.items} classById={s.classById} onDone={markDone} onOpen={editor.edit} />
      </Rise>

      <Suggestions items={s.items} suggestions={s.suggestions} onDone={s.refresh} />

      {soon.length || recs.length ? (
        <Rise delay={100} style={columns}>
          {soon.length ? (
            <View style={column}>
              <Text variant="title" style={{ paddingHorizontal: 4 }}>Coming up</Text>
              <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
                {soon.map((i, k) => <SoonRow key={i.id} item={i} cls={s.classById(i.class_id)} today={s.today} first={k === 0} onPress={() => editor.edit(i)} />)}
              </Card>
            </View>
          ) : null}
          {recs.length ? (
            <View style={column}>
              <Text variant="title" style={{ paddingHorizontal: 4 }}>What to do next</Text>
              <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
                {recs.map((r, k) => <RecRow key={r.id} rec={r} first={k === 0} />)}
              </Card>
            </View>
          ) : null}
        </Rise>
      ) : null}

      <AskBar />

      {late.length ? (
        <Rise delay={160} style={{ gap: 10 }}>
          <View style={{ gap: 3, paddingHorizontal: 4 }}>
            <Text variant="title">Did you finish these?</Text>
            <Text variant="sub" style={{ fontSize: 14 }}>They were due in the last two weeks. Check off what’s done.</Text>
          </View>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {late.slice(0, 5).map((i, k) => <ItemRow key={i.id} item={i} cls={s.classById(i.class_id)} first={k === 0} onDone={markDone} onOpen={editor.edit} />)}
          </Card>
        </Rise>
      ) : null}

      <Rise delay={200} style={{ gap: 10 }}>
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
      {editor.sheet}
    </Screen>
  );
}
