import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { AI_NAME } from '@/features/ask/ai';
import { SemMark } from '@/features/ask/SemMark';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { select } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { Field, Sheet, SheetRow } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import type { Change } from '../../../supabase/functions/_shared/adjust';
import { fmtDay } from './format';
import { readNews, type AdjustResult } from './itemActions';
import type { ClassRow } from './useSemester';

function sentence(c: Change): { head: string; detail: string } {
  if (c.kind === 'move') return { head: `${c.title} moves to ${fmtDay(c.to!)}`, detail: c.from ? `It was ${fmtDay(c.from)}.` : 'It had no date.' };
  if (c.kind === 'cancel') return { head: `${c.title} is removed`, detail: c.from ? `It was ${fmtDay(c.from)}.` : '' };
  if (c.kind === 'weight') return { head: `${c.title} is worth ${c.weight}%`, detail: c.oldWeight !== null ? `It was ${c.oldWeight}%.` : '' };
  return { head: `${c.title} is added${c.to ? ` on ${fmtDay(c.to)}` : ', with no date yet'}`, detail: c.weight ? `Worth ${c.weight}%.` : '' };
}

const TROUBLE: Record<string, string> = {
  busy: `${AI_NAME} is getting too many requests. Wait a minute and try again.`,
  no_api_key: `${AI_NAME} isn’t switched on yet. You can still change the date yourself on the calendar.`,
  ai_error: 'That didn’t go through. Try again, or change the date yourself on the calendar.',
};

/** Paste or type what the professor said; Sem proposes the edits, the student makes them. */
export function AdjustSheet({ start = '', classById, onApply, onManual, onClose }: { start?: string; onManual: () => void; classById: (id: string) => ClassRow | undefined; onApply: (c: Change[]) => Promise<void>; onClose: () => void }) {
  const [news, setNews] = useState(start);
  const [busy, setBusy] = useState<'reading' | 'saving' | null>(null);
  const [result, setResult] = useState<AdjustResult | null>(null);
  const [on, setOn] = useState<boolean[]>([]);
  const changes = result?.status === 'ok' ? result.changes : [];
  const picked = changes.filter((_, k) => on[k]);

  async function read() {
    setBusy('reading');
    const r = await readNews(news.trim(), null);
    setResult(r);
    setOn(r.status === 'ok' ? r.changes.map((c) => c.sure) : []);
    setBusy(null);
  }

  // Text handed over by Sem has already been typed once, so read it straight away
  const began = useRef(false);
  useEffect(() => {
    if (began.current || start.trim().length < 4) return;
    began.current = true;
    read();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  const footer = changes.length ? (
    <>
      <Button label={busy === 'saving' ? 'Saving…' : picked.length === 1 ? 'Make this change' : `Make ${picked.length || 'these'} changes`} disabled={!picked.length || !!busy} onPress={async () => { setBusy('saving'); await onApply(picked); }} />
      <Button label="Start over" variant="ghost" onPress={() => setResult(null)} style={{ minHeight: 44 }} />
    </>
  ) : (
    <Button label={busy ? 'Reading…' : 'Find the changes'} disabled={news.trim().length < 4 || !!busy} onPress={read} />
  );

  return (
    <Sheet title={changes.length ? 'Is this right?' : 'What changed?'} sub={changes.length ? 'Nothing changes until you say so.' : `Paste the announcement or just say it. ${AI_NAME} finds the deadlines it affects.`} onClose={onClose} footer={footer}>
      {changes.length ? (
        <View style={{ gap: 10 }}>
          {changes.map((c, k) => {
            const s = sentence(c);
            const cls = classById(c.classId);
            return (
              <Pressable key={k} accessibilityRole="checkbox" accessibilityLabel={s.head} accessibilityState={{ checked: !!on[k] }} onPress={() => { select(); setOn((a) => a.map((v, j) => (j === k ? !v : v))); }}
                style={{ borderRadius: 22, borderWidth: 1.5, borderColor: on[k] ? colors.ink : colors.line, padding: 16, flexDirection: 'row', gap: 14 }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: on[k] ? colors.ink : '#9C9C99', backgroundColor: on[k] ? colors.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {on[k] ? <Icon name="check" size={13} strokeWidth={3} color={colors.inkText} /> : null}
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
                  <Text style={{ fontSize: 16, lineHeight: 21, fontFamily: font.semibold }}>{s.head}</Text>
                  <Text variant="sub" style={{ fontSize: 14 }}>{[cls?.code ?? cls?.name, s.detail].filter(Boolean).join('. ')}</Text>
                  <Text variant="sub" style={{ fontSize: 14, lineHeight: 19 }}>“{c.quote}”</Text>
                  {c.sure ? null : <Text style={{ fontSize: 13, fontFamily: font.semibold }}>{AI_NAME} isn’t sure about this one. Check it before you tick it.</Text>}
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <>
          <Field label="What your professor said" value={news} onChangeText={setNews} multiline maxLength={4000} autoFocus placeholder="The PLS 2010 midterm is now on Friday, March 12." style={{ minHeight: 130, paddingTop: 14, paddingBottom: 14, lineHeight: 22, textAlignVertical: 'top' }} />
          {busy ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><SemMark size={26} busy /><Text variant="sub" style={{ fontSize: 15 }}>{AI_NAME} is checking it against your deadlines…</Text></View>
          ) : result?.status === 'ok' ? (
            <Text accessibilityRole="alert" style={{ lineHeight: 21 }}>{AI_NAME} didn’t find a change to any of your deadlines. Add the class or the name of the deadline, or change it yourself on the calendar.</Text>
          ) : result ? (
            <Text accessibilityRole="alert" style={{ lineHeight: 21 }}>{result.status === 'limit' ? 'You’ve used this month’s questions. You can still change dates yourself on the calendar.' : result.status === 'no_classes' ? 'Add a class first, then there’s something to change.' : TROUBLE[result.reason]}</Text>
          ) : null}
          {busy ? null : <SheetRow icon="calendar" label="Add a deadline yourself" note="To change one, tap its date on the calendar" onPress={onManual} />}
        </>
      )}
    </Sheet>
  );
}
