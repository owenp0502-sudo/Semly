import { router } from 'expo-router';
import { View } from 'react-native';
import { font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';
import { troubleText, type AskResult } from './askActions';
import { Sources } from './Sources';

const sentence = (t: string) => (/[.!?:]$/.test(t.trim()) ? t.trim() : `${t.trim()}.`);

/** What Sem says, read as one reply, with one small line under it for everything it was drawn from. */
export function AnswerView({ result, onRetry, onSources }: { result: AskResult; onRetry?: () => void; onSources?: () => void }) {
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
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 17, lineHeight: 26, fontFamily: font.medium, letterSpacing: -0.2 }}>{result.claims.map((c) => sentence(c.text)).join(' ')}</Text>
      <Sources cites={result.claims.flatMap((c) => c.cites)} removed={result.removed} onOpen={onSources} />
    </View>
  );
}
