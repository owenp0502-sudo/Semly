import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AI_NAME } from '@/features/ask/ai';
import { AnswerView } from '@/features/ask/AnswerView';
import { askSem, clearTurns, isLocal, loadTurns, type Turn } from '@/features/ask/askActions';
import { intentOf } from '@/features/ask/intent';
import { LocalAnswer, type Local } from '@/features/ask/LocalAnswer';
import { SemMark } from '@/features/ask/SemMark';
import { headsUp, recommend, whenWord } from '@/features/home/plan';
import { dueOn, useSemester } from '@/features/semester/useSemester';
import { useVault } from '@/features/vault/useVault';
import { readCache } from '@/lib/screenCache';
import { colors, font } from '@/theme/tokens';
import { BackLink } from '@/ui/BackLink';
import { Button } from '@/ui/Button';
import { select, tap } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { Rise } from '@/ui/motion';
import { useSnack } from '@/ui/Snack';
import { Text } from '@/ui/Text';
import { useLayout } from '@/ui/useLayout';
import { MAX_QUESTION } from '../../supabase/functions/_shared/ask';

const STARTERS = ['What should I work on next?', 'Quiz me', 'What happens if I turn something in late?', 'What can you do?'];

const SemLabel = () => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
    <SemMark size={26} />
    <Text style={{ fontSize: 14, fontFamily: font.semibold }}>{AI_NAME}</Text>
  </View>
);

/** Questions about the student's classes, answered only from their own files. */
export default function Ask() {
  const params = useLocalSearchParams<{ class?: string }>();
  const insets = useSafeAreaInsets();
  const snack = useSnack();
  const { wide } = useLayout();
  const v = useVault();
  const sem = useSemester();
  const [classId, setClassId] = useState<string | null>(params.class ?? null);
  const [turns, setTurns] = useState<Turn[] | null>(null);
  const [text, setText] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [sure, setSure] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const n = useRef(0);

  useEffect(() => {
    // Anything asked before the history arrives stays, after it
    loadTurns().then((old) => setTurns((now) => [...old, ...(now ?? [])])).catch(() => setTurns((now) => now ?? []));
  }, []);

  const toEnd = () => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);

  /** What Sem can say straight away, from the semester and vault already on the screen. */
  function here(q: string, inClass: string | null): Local | null {
    const intent = intentOf(q);
    if (!intent) return null;
    const pick = v.classes.find((c) => c.id === inClass) ?? v.classes.find((c) => intent.kind === 'practice' && intent.topic && [c.code, c.name].some((n) => n && n.toLowerCase() === intent.topic!.toLowerCase()));
    if (intent.kind === 'about') {
      const studied = v.classes.find((c) => v.files.some((f) => f.class_id === c.id && f.status === 'ready' && f.doc_type !== 'syllabus'));
      return { status: 'about', hasFiles: anyReady, topic: studied ? { classId: studied.id, name: studied.code ?? studied.name } : null };
    }
    if (intent.kind === 'practice') return { status: 'practice', classId: pick?.id ?? null, className: pick ? pick.code ?? pick.name : null, topic: pick && intent.topic && [pick.code, pick.name].some((n) => n?.toLowerCase() === intent.topic!.toLowerCase()) ? null : intent.topic };
    if (intent.kind === 'news') return v.classes.length ? { status: 'news', text: q } : null;
    const items = inClass ? sem.items.filter((i) => i.class_id === inClass) : sem.items;
    return {
      status: 'plan',
      recs: recommend({ items, classes: sem.classes, files: v.files, guides: readCache<{ file_id: string; title: string }[]>('guides') ?? [], today: sem.today }, 4),
      soon: headsUp(items, sem.today, 3).map((i) => ({ id: i.id, title: i.title, when: whenWord(dueOn(i)!, sem.today) })),
    };
  }

  async function ask(q: string, again?: Turn) {
    const question = q.trim();
    if (question.length < 2 || waiting) return;
    tap();
    const turn: Turn = { id: `new-${n.current++}`, question, classId: again ? again.classId : classId, result: null };
    const earlier = (turns ?? []).filter((t) => t.id !== again?.id && t.classId === turn.classId && !(t.result && isLocal(t.result))).slice(-2).map((t) => t.question);
    setTurns((all) => [...(all ?? []).filter((t) => t.id !== again?.id), turn]);
    if (!again) setText('');
    const local = here(question, turn.classId);
    if (local) {
      setTurns((all) => (all ?? []).map((t) => (t.id === turn.id ? { ...t, result: local } : t)));
      return toEnd();
    }
    setWaiting(true);
    toEnd();
    const result = await askSem(question, turn.classId, earlier);
    setTurns((all) => (all ?? []).map((t) => (t.id === turn.id ? { ...t, result } : t)));
    setWaiting(false);
    toEnd();
  }

  async function clear() {
    if (!sure) {
      setSure(true);
      setTimeout(() => setSure(false), 4000);
      return;
    }
    setSure(false);
    if (await clearTurns()) setTurns([]);
    else snack('Your questions weren’t cleared. Try again.');
  }

  const nameOf = (id: string | null) => { const c = v.classes.find((x) => x.id === id); return c ? c.code ?? c.name : null; };
  const anyReady = v.files.some((f) => f.status === 'ready') || v.classes.length > 0;
  const canSend = text.trim().length >= 2 && !waiting;
  const column = { width: '100%', maxWidth: 760, alignSelf: 'center' } as const;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.paper }}>
      <View style={{ ...column, paddingTop: 16 + insets.top, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {wide ? <View style={{ height: 44 }} /> : <BackLink fallback="/" />}
        {turns?.length && !waiting ? <Button label={sure ? 'Clear everything?' : 'Clear'} variant="ghost" onPress={clear} style={{ minHeight: 44, paddingHorizontal: 12 }} /> : null}
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ ...column, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28, gap: 34, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        {turns && !turns.length ? (
          <Rise style={{ gap: 26, paddingTop: 20 }}>
            <SemMark size={56} />
            <View style={{ gap: 10 }}>
              <Text variant="display" accessibilityRole="header" style={{ fontSize: 38, lineHeight: 40, letterSpacing: -1.5 }}>Ask {AI_NAME} about your classes.</Text>
              <Text variant="sub" style={{ fontSize: 16, lineHeight: 23, maxWidth: 480 }}>{AI_NAME} plans your week, quizzes you, and answers from what you’ve uploaded, with the page each part came from. If it isn’t in there, {AI_NAME} says so.</Text>
            </View>
            {v.loading ? null : anyReady ? (
              <View style={{ gap: 8, alignItems: 'flex-start', flexDirection: wide ? 'row' : 'column', flexWrap: 'wrap' }}>
                {STARTERS.map((q) => (
                  <Pressable key={q} accessibilityRole="button" accessibilityLabel={q} onPress={() => ask(q)} style={{ minHeight: 48, borderRadius: 24, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: colors.surface }}>
                    <Text style={{ fontSize: 15, fontFamily: font.semibold }}>{q}</Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Button label="Upload your first file" onPress={() => router.push('/add')} style={{ alignSelf: 'flex-start' }} />
            )}
          </Rise>
        ) : null}

        {(turns ?? []).map((t, k, all) => (
          <View key={t.id} style={{ gap: 16 }}>
            <View style={{ alignSelf: 'flex-end', maxWidth: '86%', alignItems: 'flex-end', gap: 5 }}>
              <View style={{ backgroundColor: colors.ink, borderRadius: 24, borderBottomRightRadius: 8, paddingVertical: 12, paddingHorizontal: 18 }}>
                <Text style={{ color: colors.inkText, fontSize: 16, lineHeight: 22, fontFamily: font.medium }}>{t.question}</Text>
              </View>
              {nameOf(t.classId) ? <Text variant="sub" style={{ fontSize: 12 }}>{nameOf(t.classId)}</Text> : null}
            </View>
            {t.result ? (
              <Rise distance={8} style={{ gap: 12 }}><SemLabel />{isLocal(t.result) ? <LocalAnswer result={t.result} onAsk={waiting ? undefined : ask} /> : <AnswerView result={t.result} onSources={k === all.length - 1 ? toEnd : undefined} onRetry={waiting ? undefined : () => ask(t.question, t)} />}</Rise>
            ) : (
              <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <SemMark size={26} busy />
                <Text variant="sub" style={{ flex: 1, fontSize: 15 }}>{AI_NAME} is reading your files and checking the answer…</Text>
              </View>
            )}
          </View>
        ))}
      </ScrollView>

      <View style={{ ...column, paddingHorizontal: 12, paddingBottom: Math.max(14, insets.bottom), paddingTop: 8, gap: 10 }}>
        {v.classes.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6, paddingHorizontal: 4 }} keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup" accessibilityLabel="Which class">
            {[{ id: null as string | null, name: 'All classes' }, ...v.classes.map((c) => ({ id: c.id as string | null, name: c.code ?? c.name }))].map((c) => {
              const on = classId === c.id;
              return (
                <Pressable key={c.id ?? 'all'} accessibilityRole="radio" accessibilityLabel={c.name} accessibilityState={{ checked: on }} onPress={() => { select(); setClassId(c.id); }}
                  style={{ minHeight: 40, borderRadius: 20, paddingHorizontal: 15, justifyContent: 'center', backgroundColor: on ? colors.ink : colors.surface }}>
                  <Text style={{ fontSize: 13, fontFamily: font.semibold, color: on ? colors.inkText : colors.ink }}>{c.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, backgroundColor: colors.surface, borderRadius: 30, paddingLeft: 20, paddingRight: 8, paddingVertical: 8 }}>
          <TextInput
            accessibilityLabel="Your question" value={text} onChangeText={setText} maxLength={MAX_QUESTION} multiline placeholder={classId && nameOf(classId) ? `Ask ${AI_NAME} about ${nameOf(classId)}` : `Ask ${AI_NAME} about your classes`} placeholderTextColor={colors.ash}
            onKeyPress={(e) => {
              const k = e.nativeEvent as unknown as { key: string; shiftKey?: boolean; isComposing?: boolean };
              if (Platform.OS === 'web' && k.key === 'Enter' && !k.shiftKey && !k.isComposing) { e.preventDefault(); ask(text); }
            }}
            style={{ flex: 1, minWidth: 0, minHeight: 44, maxHeight: 130, paddingTop: 11, paddingBottom: 11, fontSize: 16, lineHeight: 22, fontFamily: font.regular, color: colors.ink, outlineStyle: 'none', fieldSizing: 'content' } as object}
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Ask" accessibilityState={{ disabled: !canSend }} disabled={!canSend} onPress={() => ask(text)}
            style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: canSend ? colors.ink : colors.chip }}>
            <Icon name="up" size={18} strokeWidth={2.2} color={canSend ? colors.inkText : colors.ash} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
