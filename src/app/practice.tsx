import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AI_NAME } from '@/features/ask/ai';
import { Sources } from '@/features/ask/Sources';
import { SemMark } from '@/features/ask/SemMark';
import { useAuth } from '@/features/auth/AuthProvider';
import { getPractice, saveAnswer, type Practice, type PracticeResult } from '@/features/practice/practice';
import { useVault } from '@/features/vault/useVault';
import { colors, font } from '@/theme/tokens';
import { BackLink } from '@/ui/BackLink';
import { Button } from '@/ui/Button';
import { success, tap } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { Rise } from '@/ui/motion';
import { Choice, Choices, Field } from '@/ui/Sheet';
import { PageSkeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';

type Mark = { picked: string; right: boolean };

const TROUBLE: Record<string, { title: string; body: string; upload?: boolean }> = {
  no_material: { title: `${AI_NAME} has nothing to quiz you on yet.`, body: 'A syllabus only has dates and rules. Upload slides, notes or a reading for this class and come back.', upload: true },
  topic_not_found: { title: 'That topic isn’t in your files.', body: 'Try another word for it, leave the topic empty, or upload something that covers it.', upload: true },
  none_held_up: { title: 'No question passed the check.', body: `${AI_NAME} only keeps questions your files can prove. Try again, or upload more for this class.`, upload: true },
  limit: { title: 'You’ve used this month’s questions.', body: 'They come back on the first of next month.' },
  busy: { title: `${AI_NAME} is getting too many requests.`, body: 'Wait a minute and try again. This one wasn’t counted.' },
  no_api_key: { title: `${AI_NAME} isn’t switched on yet.`, body: 'Nothing was counted.' },
  ai_error: { title: 'That didn’t go through.', body: 'Try again in a minute. This one wasn’t counted.' },
};

/** One question at a time. The answer shows why it's right and the page it came from. */
function Question({ q, mark, onMark }: { q: Practice; mark?: Mark; onMark: (m: Mark) => void }) {
  const [shown, setShown] = useState(false);
  const open = !!mark || shown;
  const bare = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const said = bare(q.why).includes(bare(q.answer)); // the explanation already gives the answer
  return (
    <View style={{ gap: 14 }}>
      <View style={{ backgroundColor: colors.ink, borderRadius: 30, padding: 24, minHeight: 170, justifyContent: 'flex-end', gap: 12 }}>
        <Text style={{ fontSize: 14, color: colors.inkMuted }}>{q.topic}</Text>
        <Text accessibilityRole="header" style={{ fontSize: 23, lineHeight: 30, fontFamily: font.semibold, letterSpacing: -0.6, color: colors.inkText }}>{q.prompt}</Text>
      </View>
      {q.type === 'choice' ? (
        <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
          {q.options.map((o) => {
            const right = o === q.answer;
            const mine = mark?.picked === o;
            const lit = !!mark && right;
            return (
              <Pressable key={o} accessibilityRole="radio" accessibilityLabel={mark ? `${o}${right ? ', right answer' : mine ? ', your answer' : ''}` : o} accessibilityState={{ checked: mine, disabled: !!mark }} disabled={!!mark}
                onPress={() => { if (right) success(); else tap(); onMark({ picked: o, right }); }}
                style={{ minHeight: 58, borderRadius: 22, borderWidth: 1.5, borderColor: lit || mine ? colors.ink : colors.surface, backgroundColor: lit ? colors.ink : colors.surface, paddingVertical: 14, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: mark && !right && !mine ? 0.5 : 1 }}>
                <Text style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 22, fontFamily: font.medium, color: lit ? colors.inkText : colors.ink }}>{o}</Text>
                {lit ? <Icon name="check" size={18} strokeWidth={2.6} color={colors.inkText} /> : mine ? <Icon name="close" size={18} strokeWidth={2.2} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : open ? null : (
        <View style={{ gap: 10 }}>
          <Text variant="sub" style={{ fontSize: 15, lineHeight: 21, paddingHorizontal: 4 }}>Answer it in your head or on paper first.</Text>
          <Button label="Show the answer" onPress={() => setShown(true)} />
        </View>
      )}
      {open ? (
        <Rise distance={8} style={{ gap: 14, paddingHorizontal: 4, paddingTop: 4 }}>
          <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
            <Text style={{ fontSize: 19, lineHeight: 25, fontFamily: font.bold, letterSpacing: -0.5 }}>{q.type === 'short' ? (said ? q.why : q.answer) : mark?.right ? 'Right.' : 'Not this time.'}</Text>
            {q.type === 'choice' || !said ? <Text style={{ fontSize: 16, lineHeight: 23 }}>{q.why}</Text> : null}
          </View>
          <Sources cites={q.cites} />
          {q.type === 'short' && !mark ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="I missed it" variant="secondary" onPress={() => onMark({ picked: 'missed', right: false })} style={{ flex: 1 }} />
              <Button label="I had it" onPress={() => { success(); onMark({ picked: 'had it', right: true }); }} style={{ flex: 1 }} />
            </View>
          ) : null}
        </Rise>
      ) : null}
    </View>
  );
}

/** Sem as a tutor: practice written from the student's own slides and notes. */
export default function PracticePage() {
  const params = useLocalSearchParams<{ class?: string; topic?: string }>();
  const insets = useSafeAreaInsets();
  const { userId } = useAuth();
  const v = useVault();
  const [picked, setPicked] = useState<string | null>(params.class ?? null);
  const [topic, setTopic] = useState(params.topic ?? '');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState<Mark[]>([]);
  const started = useRef(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const study = v.files.filter((f) => f.status === 'ready' && f.doc_type !== 'syllabus');
  // Until the student picks: the class that covers the topic they came with, else the one with the most to study from
  const about = (params.topic ?? '').trim().toLowerCase();
  const size = (id: string) => study.filter((f) => f.class_id === id).length;
  const covers = about ? study.find((f) => f.class_id && [f.title, ...f.topics].some((t) => t.toLowerCase().includes(about)))?.class_id : null;
  const classId = picked ?? covers ?? [...v.classes].sort((a, b) => size(b.id) - size(a.id))[0]?.id ?? null;
  const cls = v.classes.find((c) => c.id === classId);
  const topics = [...new Map(study.filter((f) => f.class_id === classId).flatMap((f) => f.topics).map((t) => [t.toLowerCase(), t])).values()].slice(0, 8);

  async function start() {
    if (!classId || busy) return;
    setBusy(true);
    setResult(null);
    setAt(0);
    setMarks([]);
    setResult(await getPractice(classId, topic.trim() || null));
    setBusy(false);
  }
  // Coming from a "Practice" button with everything chosen, go straight in
  const ready = !v.loading && !!classId && !!(params.class || params.topic);
  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const questions = result?.status === 'ok' ? result.questions : [];
  const over = questions.length > 0 && at >= questions.length;
  const q = questions[at];
  const trouble = result && result.status !== 'ok' ? TROUBLE[result.status === 'failed' ? result.reason : result.status] : null;
  const missed = questions.filter((_, k) => marks[k] && !marks[k].right);

  function mark(m: Mark) {
    setMarks((all) => { const next = [...all]; next[at] = m; return next; });
    if (result?.status === 'ok' && result.sessionId && userId) saveAnswer(userId, result.sessionId, q, m.picked, m.right);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
  }

  return (
    <ScrollView ref={scroll} style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={{ paddingTop: 16 + insets.top, paddingBottom: 40 + insets.bottom, paddingHorizontal: 16, gap: 20, width: '100%', maxWidth: 640, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      <BackLink fallback="/study" />
      {v.loading ? <PageSkeleton /> : busy ? (
        <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 18, paddingTop: 90 }}>
          <SemMark size={64} busy />
          <View style={{ gap: 6, alignItems: 'center' }}>
            <Text style={{ fontSize: 22, lineHeight: 28, fontFamily: font.bold, letterSpacing: -0.7, textAlign: 'center' }}>Writing questions from your files</Text>
            <Text variant="sub" style={{ fontSize: 15, lineHeight: 21, textAlign: 'center', maxWidth: 320 }}>{AI_NAME} checks each one against the page it came from and throws out any it can’t prove.</Text>
          </View>
        </View>
      ) : q ? (
        <>
          <View accessibilityRole="progressbar" accessibilityLabel={`Question ${at + 1} of ${questions.length}`} style={{ flexDirection: 'row', gap: 4 }}>
            {questions.map((_, k) => <View key={k} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: k < at || marks[k] ? colors.ink : k === at ? '#8A8A87' : colors.line }} />)}
          </View>
          <Rise key={at} distance={10}><Question q={q} mark={marks[at]} onMark={mark} /></Rise>
          {marks[at] ? <Button label={at + 1 < questions.length ? 'Next question' : 'See how you did'} onPress={() => { setAt(at + 1); scroll.current?.scrollTo({ y: 0, animated: false }); }} /> : null}
        </>
      ) : over ? (
        <Rise style={{ gap: 20 }}>
          <View style={{ backgroundColor: colors.ink, borderRadius: 30, padding: 24, gap: 6 }}>
            <Text style={{ fontSize: 64, lineHeight: 66, fontFamily: font.bold, letterSpacing: -3, color: colors.inkText }}>{questions.length - missed.length} of {questions.length}</Text>
            <Text style={{ fontSize: 16, lineHeight: 22, color: colors.inkMuted }}>{missed.length ? 'Go back over these, then run it again.' : `All of them. Try another topic, or upload more for ${cls ? cls.code ?? cls.name : 'this class'}.`}</Text>
          </View>
          {missed.map((m) => (
            <View key={m.prompt} style={{ backgroundColor: colors.surface, borderRadius: 24, padding: 18, gap: 10 }}>
              <Text variant="sub">{m.topic}</Text>
              <Text style={{ fontSize: 16, lineHeight: 22, fontFamily: font.semibold }}>{m.prompt}</Text>
              <Text style={{ fontSize: 15, lineHeight: 21 }}>{m.why}</Text>
              <Sources cites={m.cites} />
            </View>
          ))}
          <Button label="New questions" onPress={start} />
          <Button label="Change the topic" variant="ghost" onPress={() => { setResult(null); setTopic(''); }} />
        </Rise>
      ) : (
        <>
          <View style={{ gap: 10, paddingHorizontal: 4 }}>
            <Text variant="display" accessibilityRole="header" style={{ fontSize: 38, lineHeight: 40, letterSpacing: -1.5 }}>{trouble ? trouble.title : 'Practice before it counts.'}</Text>
            <Text variant="sub" style={{ fontSize: 16, lineHeight: 23 }}>{trouble ? trouble.body : `${AI_NAME} writes questions from your own slides and notes, and shows you the page behind every answer.`}</Text>
          </View>
          {!study.length && !trouble ? (
            <Button label="Upload slides or notes" onPress={() => router.push('/add')} style={{ alignSelf: 'flex-start' }} />
          ) : (
            <View style={{ backgroundColor: colors.surface, borderRadius: 28, padding: 20, gap: 22 }}>
              {v.classes.length > 1 ? <Choices label="Class">{v.classes.map((c) => <Choice key={c.id} label={c.code ?? c.name} on={classId === c.id} onPress={() => { setPicked(c.id); setTopic(''); setResult(null); }} />)}</Choices> : null}
              <Field label="Topic, if you want one" value={topic} onChangeText={setTopic} maxLength={120} placeholder="Everything in this class" onSubmitEditing={start} />
              {topics.length ? <Choices label="From your files">{topics.map((t) => <Choice key={t} label={t} on={topic.toLowerCase() === t.toLowerCase()} onPress={() => setTopic(topic.toLowerCase() === t.toLowerCase() ? '' : t)} />)}</Choices> : null}
              <Button label={trouble ? 'Try again' : 'Start'} disabled={!classId} onPress={start} />
              {trouble?.upload ? <Button label="Upload something" variant="ghost" onPress={() => router.push('/add')} /> : null}
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}
