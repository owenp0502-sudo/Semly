import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { AI_NAME } from '@/features/ask/ai';
import { AskBar } from '@/features/ask/AskBar';
import { SemMark } from '@/features/ask/SemMark';
import { BlankHero } from '@/features/semester/blank';
import { fmtDay } from '@/features/semester/format';
import { relativeDue } from '@/features/semester/relative';
import { dueOn, useSemester } from '@/features/semester/useSemester';
import { BlankGuide, BlankQuestion } from '@/features/study/BlankGuide';
import { nextExam, readyToOrganize } from '@/features/study/pick';
import { loadWeak, type Weak } from '@/features/practice/practice';
import { useVault } from '@/features/vault/useVault';
import { readCache, writeCache } from '@/lib/screenCache';
import { supabase } from '@/lib/supabase';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Icon, type IconName } from '@/ui/icons';
import { Columns } from '@/ui/Columns';
import { Pressy, Rise } from '@/ui/motion';
import { Screen } from '@/ui/Screen';
import { PageSkeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { useLayout } from '@/ui/useLayout';
import { UploadButton } from '@/ui/TopAction';

type Guide = { file_id: string; title: string; created_at: string };

function Line({ icon, title, sub, first, onPress }: { icon: IconName; title: string; sub: string; first: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderTopWidth: first ? 0 : 1, borderTopColor: '#ECECEA' }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={18} /></View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text numberOfLines={2} style={{ fontSize: 15, lineHeight: 20, fontFamily: font.semibold }}>{title}</Text>
        {sub ? <Text variant="sub" numberOfLines={1}>{sub}</Text> : null}
      </View>
      <Icon name="chevron" size={16} color={colors.ash} />
    </Pressable>
  );
}

export default function Study() {
  const { columns } = useLayout();
  const s = useSemester();
  const v = useVault();
  const cached = readCache<Guide[]>('guides');
  const [weak, setWeak] = useState<Weak[]>(readCache<Weak[]>('weak') ?? []);
  const [guides, setGuides] = useState<Guide[] | null>(cached ?? null);

  useFocusEffect(
    useCallback(() => {
      loadWeak().then((w) => { writeCache('weak', w); setWeak(w); }).catch(() => {});
      supabase.from('note_versions').select('file_id, title, created_at').order('created_at', { ascending: false }).then(({ data, error }) => {
        const next = error ? readCache<Guide[]>('guides') ?? [] : ((data as Guide[]) ?? []);
        writeCache('guides', next);
        setGuides(next);
      });
    }, []),
  );

  if (s.loading || v.loading || !guides) return <Screen title="Study" right={s.classes.length ? <UploadButton /> : undefined}><PageSkeleton /></Screen>;

  const exam = nextExam(s.items, s.today);
  const examClass = exam ? s.classById(exam.class_id) : undefined;
  const ready = readyToOrganize(v.files, new Set(guides.map((g) => g.file_id)), exam?.class_id);
  const code = (classId?: string | null) => {
    const c = classId ? s.classById(classId) : undefined;
    return c ? c.code ?? c.name : 'Unsorted';
  };
  const fileOf = new Map(v.files.map((f) => [f.id, f]));
  const examFiles = exam ? v.files.filter((f) => f.class_id === exam.class_id && f.status === 'ready' && f.doc_type !== 'syllabus').length : 0;

  const shelves = (
    <>
      {guides.length ? (
        <Rise delay={80} style={{ gap: 10 }}>
          <Text variant="title" style={{ paddingHorizontal: 4 }}>Study guides</Text>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {guides.map((g, k) => (
              <Line key={g.file_id} first={k === 0} icon="book" title={g.title} sub={code(fileOf.get(g.file_id)?.class_id)} onPress={() => router.push(`/file/${g.file_id}`)} />
            ))}
          </Card>
        </Rise>
      ) : null}

      {ready.length ? (
        <Rise delay={140} style={{ gap: 10 }}>
          <View style={{ gap: 3, paddingHorizontal: 4 }}>
            <Text variant="title">Ready to turn into a guide</Text>
            <Text variant="sub" style={{ fontSize: 14 }}>Open one and tap “Organize it for me.”</Text>
          </View>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {ready.slice(0, 6).map((f, k) => (
              <Line key={f.id} first={k === 0} icon={f.doc_type === 'lecture' ? 'file' : 'text'} title={f.title} sub={code(f.class_id)} onPress={() => router.push(`/file/${f.id}`)} />
            ))}
          </Card>
        </Rise>
      ) : null}

      {!guides.length ? (
        <Rise delay={120} style={{ gap: 12 }}>
          <View style={{ gap: 3, paddingHorizontal: 4 }}>
            <Text variant="title">What a study guide looks like</Text>
            <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>Built only from what you add. Each part links to the page it came from.</Text>
          </View>
          <BlankGuide />
          {ready.length ? null : <Button label="Upload notes or slides" onPress={() => router.push('/add')} />}
        </Rise>
      ) : null}
    </>
  );

  return (
    <Screen title="Study" right={s.classes.length ? <UploadButton /> : undefined}>
      <Columns
        left={<>
      {exam ? (
        <Rise>
          <View style={{ backgroundColor: colors.ink, borderRadius: 30, padding: 22, gap: 18 }}>
            <View style={{ alignSelf: 'flex-start', backgroundColor: colors.inkText, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5 }}>
              <Text style={{ fontFamily: font.bold, fontSize: 13 }}>{relativeDue(dueOn(exam)!, s.today)}</Text>
            </View>
            <View style={{ gap: 6 }}>
              <Text style={{ color: colors.inkText, fontFamily: font.bold, fontSize: 30, lineHeight: 33, letterSpacing: -1 }}>{exam.title}</Text>
              <Text style={{ color: colors.inkMuted, fontSize: 15, lineHeight: 21 }}>
                {[examClass?.code ?? examClass?.name, fmtDay(dueOn(exam)!), exam.weight ? `${exam.weight}% of the grade` : null].filter(Boolean).join(', ')}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={{ flex: 1, color: colors.inkMuted, fontSize: 14, lineHeight: 19 }}>
                {examFiles ? `${examFiles} ${examFiles === 1 ? 'file' : 'files'} from this class to study from.` : 'Upload this class’s slides and notes so Sem can quiz you.'}
              </Text>
              <Button label={examFiles ? 'Quiz me' : 'Upload'} variant="inverse" onPress={() => router.push(examFiles ? `/practice?class=${exam.class_id}` : '/add')} style={{ minHeight: 42, paddingHorizontal: 18 }} />
            </View>
          </View>
        </Rise>
      ) : !s.classes.length ? (
        <Rise>
          <BlankHero title="Study from your own files" body="Upload slides, notes or old quizzes. Semly turns them into study guides, and Sem quizzes you before the exam." action="Upload something" onAction={() => router.push('/add')} />
        </Rise>
      ) : null}

        {columns ? shelves : null}
        </>}
        right={<>
      {s.classes.length ? (
        <Rise delay={50}>
          <Pressy scaleTo={0.985} accessibilityRole="button" accessibilityLabel="Practice with Sem" onPress={() => router.push('/practice')} style={{ backgroundColor: colors.surface, borderRadius: 28, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <SemMark size={48} />
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text style={{ fontSize: 18, lineHeight: 23, fontFamily: font.bold, letterSpacing: -0.5 }}>Practice with {AI_NAME}</Text>
              <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>Pick a class and a topic. Every question comes from your own files.</Text>
            </View>
            <Icon name="chevron" size={16} color={colors.ash} />
          </Pressy>
        </Rise>
      ) : null}

      {weak.length ? (
        <Rise delay={70} style={{ gap: 10 }}>
          <View style={{ gap: 3, paddingHorizontal: 4 }}>
            <Text variant="title">Go back over</Text>
            <Text variant="sub" style={{ fontSize: 14 }}>You missed these last time.</Text>
          </View>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {weak.map((w, k) => <Line key={`${w.classId}${w.topic}`} first={k === 0} icon="target" title={w.topic} sub={code(w.classId)} onPress={() => router.push(`/practice?class=${w.classId}&topic=${encodeURIComponent(w.topic)}`)} />)}
          </Card>
        </Rise>
      ) : null}

      <AskBar />

          {s.classes.length ? null : (
            <Rise delay={100} style={{ gap: 12 }}>
              <View style={{ gap: 3, paddingHorizontal: 4 }}>
                <Text variant="title">What practice looks like</Text>
                <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>A question from your files, then why the answer is right and where it says so.</Text>
              </View>
              <BlankQuestion />
            </Rise>
          )}
        </>}
      />
      {columns ? null : shelves}
    </Screen>
  );
}
