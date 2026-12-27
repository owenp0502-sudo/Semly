import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AI_NAME } from '@/features/ask/ai';
import { AnswerView } from '@/features/ask/AnswerView';
import { askSem, clearTurns, loadTurns, type Turn } from '@/features/ask/askActions';
import { SemMark } from '@/features/ask/SemMark';
import { useVault } from '@/features/vault/useVault';
import { colors, font } from '@/theme/tokens';
import { BackLink } from '@/ui/BackLink';
import { Button } from '@/ui/Button';
import { select, tap } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { Rise } from '@/ui/motion';
import { useSnack } from '@/ui/Snack';
import { Text } from '@/ui/Text';
import { MAX_QUESTION } from '../../supabase/functions/_shared/ask';

const STARTERS = ['What’s due next?', 'What happens if I turn something in late?', 'How is my grade worked out?'];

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
  const v = useVault();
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

  async function ask(q: string, again?: Turn) {
    const question = q.trim();
    if (question.length < 2 || waiting) return;
    tap();
    const turn: Turn = { id: `new-${n.current++}`, question, classId: again ? again.classId : classId, result: null };
    const earlier = (turns ?? []).filter((t) => t.id !== again?.id && t.classId === turn.classId).slice(-2).map((t) => t.question);
    setTurns((all) => [...(all ?? []).filter((t) => t.id !== again?.id), turn]);
    if (!again) setText('');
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
  const column = { width: '100%', maxWidth: 720, alignSelf: 'center' } as const;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.paper }}>
      <View style={{ ...column, paddingTop: 16 + insets.top, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <BackLink fallback="/" />
        {turns?.length && !waiting ? <Button label={sure ? 'Clear everything?' : 'Clear'} variant="ghost" onPress={clear} style={{ minHeight: 44, paddingHorizontal: 12 }} /> : null}
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ ...column, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28, gap: 34, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        {turns && !turns.length ? (
          <Rise style={{ gap: 26, paddingTop: 20 }}>
            <SemMark size={56} />
            <View style={{ gap: 10 }}>
              <Text variant="display" accessibilityRole="header" style={{ fontSize: 38, lineHeight: 40, letterSpacing: -1.5 }}>Ask {AI_NAME} about your classes.</Text>
              <Text variant="sub" style={{ fontSize: 16, lineHeight: 23, maxWidth: 480 }}>{AI_NAME} answers only from the files you’ve added, and shows where each part came from. If it isn’t in there, {AI_NAME} says so.</Text>
            </View>
            {v.loading ? null : anyReady ? (
              <View style={{ gap: 8, alignItems: 'flex-start' }}>
                {STARTERS.map((q) => (
                  <Pressable key={q} accessibilityRole="button" accessibilityLabel={q} onPress={() => ask(q)} style={{ minHeight: 48, borderRadius: 24, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: colors.surface }}>
                    <Text style={{ fontSize: 15, fontFamily: font.semibold }}>{q}</Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Button label="Add your first file" onPress={() => router.push('/add')} style={{ alignSelf: 'flex-start' }} />
            )}
          </Rise>
        ) : null}

        {(turns ?? []).map((t) => (
          <View key={t.id} style={{ gap: 16 }}>
            <View style={{ alignSelf: 'flex-end', maxWidth: '86%', alignItems: 'flex-end', gap: 5 }}>
              <View style={{ backgroundColor: colors.ink, borderRadius: 24, borderBottomRightRadius: 8, paddingVertical: 12, paddingHorizontal: 18 }}>
                <Text style={{ color: colors.inkText, fontSize: 16, lineHeight: 22, fontFamily: font.medium }}>{t.question}</Text>
              </View>
              {nameOf(t.classId) ? <Text variant="sub" style={{ fontSize: 12 }}>{nameOf(t.classId)}</Text> : null}
            </View>
            {t.result ? (
              <Rise distance={8} style={{ gap: 12 }}><SemLabel /><AnswerView result={t.result} onRetry={waiting ? undefined : () => ask(t.question, t)} /></Rise>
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
