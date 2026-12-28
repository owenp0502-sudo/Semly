import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { select } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { Text } from '@/ui/Text';
import type { Cite } from '../../../supabase/functions/_shared/grounded';
import { troubleText, type AskResult } from './askActions';

const label = (c: Cite) => (c.kind === 'page' ? `${c.title}${c.page ? `, page ${c.page}` : ''}` : c.kind === 'deadline' ? `Deadlines, ${c.title}` : `Grading, ${c.title}`);

function open(c: Cite) {
  if (c.kind === 'page' && c.fileId) router.push(`/file/${c.fileId}${c.page ? `?page=${c.page}` : ''}`);
  else if (c.classId) router.push(`/class/${c.classId}`);
  else if (c.fileId) router.push(`/file/${c.fileId}`);
}

/** Where a sentence came from. Tap it to read the exact words, then open the page they're on. */
function Source({ cite }: { cite: Cite }) {
  const [shown, setShown] = useState(false);
  return (
    <View style={{ gap: 8, alignItems: 'flex-start', maxWidth: '100%' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Source: ${label(cite)}`}
        accessibilityState={{ expanded: shown }}
        onPress={() => { select(); setShown((s) => !s); }}
        style={{ minHeight: 36, maxWidth: '100%', borderRadius: 18, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: shown ? colors.ink : colors.surface }}
      >
        <Icon name={cite.kind === 'page' ? 'file' : 'calendar'} size={14} color={shown ? colors.inkText : colors.ink} />
        <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 13, fontFamily: font.semibold, color: shown ? colors.inkText : colors.ink }}>{label(cite)}</Text>
      </Pressable>
      {shown ? (
        <View style={{ alignSelf: 'stretch', backgroundColor: colors.surface, borderRadius: 20, padding: 16, gap: 12 }}>
          <Text style={{ fontSize: 15, lineHeight: 22 }}>“{cite.quote}”</Text>
          <Button label={cite.kind !== 'page' ? 'Open the class' : cite.page ? `Open page ${cite.page}` : 'Open the file'} variant="secondary" onPress={() => open(cite)} style={{ alignSelf: 'flex-start', minHeight: 40 }} />
        </View>
      ) : null}
    </View>
  );
}

export function AnswerView({ result, onRetry }: { result: AskResult; onRetry?: () => void }) {
  if (result.status !== 'answered') {
    const t = troubleText(result);
    return (
      <View style={{ gap: 12, alignItems: 'flex-start' }}>
        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: 18, lineHeight: 24, fontFamily: font.semibold, letterSpacing: -0.4 }}>{t.title}</Text>
          <Text variant="sub" style={{ fontSize: 15, lineHeight: 21, maxWidth: 480 }}>{t.body}</Text>
        </View>
        {result.status === 'failed' && onRetry ? <Button label="Try again" variant="secondary" onPress={onRetry} style={{ minHeight: 44 }} /> : null}
        {result.status === 'not_in_files' || result.status === 'no_files' ? <Button label="Upload a file" variant="secondary" onPress={() => router.push('/add')} style={{ minHeight: 44 }} /> : null}
      </View>
    );
  }
  return (
    <View style={{ gap: 18 }}>
      {result.claims.map((c, i) => (
        <View key={i} style={{ gap: 9 }}>
          <Text style={{ fontSize: i ? 16 : 19, lineHeight: i ? 23 : 26, fontFamily: i ? font.medium : font.semibold, letterSpacing: i ? -0.2 : -0.5 }}>{c.text}</Text>
          <View style={{ gap: 8 }}>{c.cites.slice(0, 2).map((x, k) => <Source key={k} cite={x} />)}</View>
        </View>
      ))}
      {result.removed ? <Text variant="sub" style={{ fontSize: 13, lineHeight: 18 }}>Left out {result.removed === 1 ? 'one sentence' : `${result.removed} sentences`} your files didn’t back up.</Text> : null}
    </View>
  );
}
