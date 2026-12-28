import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import type { Rec } from '@/features/home/plan';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Icon, type IconName } from '@/ui/icons';
import { Text } from '@/ui/Text';
import { AI_NAME } from './ai';

/** Answers Sem gives without reading files: what it does, what to do next, and where to go. All from the student's own data. */
export type Local =
  | { status: 'about'; topic: { classId: string; name: string } | null; hasFiles: boolean }
  | { status: 'plan'; recs: Rec[]; soon: { id: string; title: string; when: string }[] }
  | { status: 'practice'; classId: string | null; topic: string | null; className: string | null }
  | { status: 'news'; text: string };

const Head = ({ children }: { children: string }) => <Text style={{ fontSize: 19, lineHeight: 26, fontFamily: font.semibold, letterSpacing: -0.5 }}>{children}</Text>;

function Do({ icon, title, sub, first, onPress }: { icon: IconName; title: string; sub: string; first: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16, borderTopWidth: first ? 0 : 1, borderTopColor: '#ECECEA' }}>
      <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={17} /></View>
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <Text style={{ fontSize: 15, lineHeight: 20, fontFamily: font.semibold }}>{title}</Text>
        <Text variant="sub" style={{ fontSize: 14, lineHeight: 19 }}>{sub}</Text>
      </View>
      <Icon name="chevron" size={15} color={colors.ash} />
    </Pressable>
  );
}
const List = ({ children }: { children: React.ReactNode }) => <View style={{ backgroundColor: colors.surface, borderRadius: 22, overflow: 'hidden' }}>{children}</View>;

export function LocalAnswer({ result: r, onAsk }: { result: Local; onAsk?: (q: string) => void }) {
  if (r.status === 'about')
    return (
      <View style={{ gap: 14 }}>
        <Head>I know your classes, from what you upload. Here’s what I can do.</Head>
        <List>
          <Do first icon="check" title="Tell you what to work on" sub="From your real deadlines and what they’re worth" onPress={() => (onAsk ? onAsk('What should I work on next?') : router.push('/'))} />
          <Do first={false} icon="tutor" title={r.topic ? `Quiz you on ${r.topic.name}` : 'Quiz you before an exam'} sub="Questions written from your own slides and notes" onPress={() => router.push(r.topic ? `/practice?class=${r.topic.classId}` : '/practice')} />
          <Do first={false} icon="search" title="Answer questions about a class" sub="Due dates, rules, grades, anything in your files, with the page it came from" onPress={() => onAsk?.('When is my next exam?')} />
          <Do first={false} icon="calendar" title="Move a deadline" sub="Tell me what your professor changed" onPress={() => router.push('/semester?news=')} />
        </List>
        <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>{r.hasFiles ? 'If something isn’t in your files, I say so instead of guessing. The more you upload, the more I can do.' : 'I start with nothing, so upload a syllabus, slides or notes first.'}</Text>
        {r.hasFiles ? null : <Button label="Upload something" onPress={() => router.push('/add')} style={{ alignSelf: 'flex-start', minHeight: 46 }} />}
      </View>
    );
  if (r.status === 'plan')
    return (
      <View style={{ gap: 14 }}>
        <Head>{r.recs.length ? 'Here’s what I’d do, in this order.' : 'Nothing needs you right now.'}</Head>
        {r.recs.length ? <List>{r.recs.map((x, k) => <Do key={x.id} first={k === 0} icon={x.icon} title={x.title} sub={x.why} onPress={() => router.push(x.to as never)} />)}</List> : null}
        {r.soon.length ? <Text style={{ fontSize: 15, lineHeight: 22 }}>Coming up: {r.soon.map((s) => `${s.title} ${s.when}`).join('; ')}.</Text> : null}
        {!r.recs.length && !r.soon.length ? <Text variant="sub" style={{ fontSize: 15, lineHeight: 21 }}>I don’t see any deadlines ahead. If that’s wrong, upload a syllabus and I’ll fill them in.</Text> : null}
      </View>
    );
  if (r.status === 'practice')
    return (
      <View style={{ gap: 14, alignItems: 'flex-start' }}>
        <Head>{`Let’s practice${r.topic ? ` ${r.topic}` : r.className ? ` ${r.className}` : ''}.`}</Head>
        <Text variant="sub" style={{ fontSize: 15, lineHeight: 21, maxWidth: 480 }}>{`${AI_NAME} writes the questions from your own files, and every answer shows its page.`}</Text>
        <Button label="Start" onPress={() => router.push(`/practice?${[r.classId ? `class=${r.classId}` : '', r.topic ? `topic=${encodeURIComponent(r.topic)}` : ''].filter(Boolean).join('&')}` as never)} style={{ minHeight: 48, paddingHorizontal: 28 }} />
      </View>
    );
  return (
    <View style={{ gap: 14, alignItems: 'flex-start' }}>
      <Head>Want me to change your calendar?</Head>
      <Text variant="sub" style={{ fontSize: 15, lineHeight: 21, maxWidth: 480 }}>I’ll find which deadline that is and show you the change before anything moves.</Text>
      <Button label="Find the change" onPress={() => router.push(`/semester?news=${encodeURIComponent(r.text)}`)} style={{ minHeight: 48 }} />
    </View>
  );
}
