import { router } from 'expo-router';
import { View } from 'react-native';
import { AI_NAME } from '@/features/ask/ai';
import { colors, font } from '@/theme/tokens';
import { Icon } from '@/ui/icons';
import { Pressy } from '@/ui/motion';
import { Text } from '@/ui/Text';

/** What each kind of file lets Semly do. A syllabus is where it starts, not all it's for. */
export const KINDS = [
  { key: 'syllabus', icon: 'calendar', label: 'Syllabus', gets: 'Every deadline, grade weight and rule', types: ['syllabus'] },
  { key: 'slides', icon: 'file', label: 'Slides and readings', gets: 'Answers to your questions, and practice', types: ['lecture', 'other'] },
  { key: 'notes', icon: 'book', label: 'Your notes', gets: 'Study guides in your own words', types: ['notes', 'study_guide'] },
  { key: 'work', icon: 'target', label: 'Homework and old quizzes', gets: 'Practice at your class’s level', types: ['assignment', 'exam'] },
] as const;

type F = { doc_type: string | null; status: string };
export const coverage = (files: F[]) => KINDS.map((k) => ({ ...k, count: files.filter((f) => f.status === 'ready' && (k.types as readonly string[]).includes(f.doc_type ?? '')).length }));

/** What Sem has for a class, and what each missing piece would add. */
export function Coverage({ files, name }: { files: F[]; name: string }) {
  const rows = coverage(files);
  const have = rows.filter((r) => r.count).length;
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: 28, padding: 20, gap: 16 }}>
      <View style={{ gap: 10 }}>
        <View style={{ gap: 3 }}>
          <Text variant="title">What {AI_NAME} has for {name}</Text>
          <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>{have === rows.length ? 'Everything it needs. Keep adding as the term goes.' : 'The more it has, the better it can help you.'}</Text>
        </View>
        <View accessibilityLabel={`${have} of ${rows.length} kinds uploaded`} style={{ flexDirection: 'row', gap: 4 }}>
          {rows.map((r) => <View key={r.key} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: r.count ? colors.ink : colors.line }} />)}
        </View>
      </View>
      <View style={{ gap: 14 }}>
        {rows.map((r) => (
          <View key={r.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: r.count ? 0 : 1.5, borderStyle: 'dashed', borderColor: '#9C9C99', backgroundColor: r.count ? colors.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              {r.count ? <Icon name="check" size={13} strokeWidth={3} color={colors.inkText} /> : null}
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
              <Text style={{ fontSize: 15, lineHeight: 20, fontFamily: font.semibold }}>{r.label}</Text>
              <Text variant="sub" style={{ fontSize: 14, lineHeight: 19 }}>{r.gets}</Text>
            </View>
            {r.count ? <Text variant="sub">{r.count} {r.count === 1 ? 'file' : 'files'}</Text> : (
              <Pressy accessibilityRole="button" accessibilityLabel={`Upload ${r.label.toLowerCase()}`} onPress={() => router.push('/add')} style={{ minHeight: 38, borderRadius: 19, paddingHorizontal: 15, justifyContent: 'center', backgroundColor: colors.chip }}>
                <Text style={{ fontSize: 14, fontFamily: font.semibold }}>Upload</Text>
              </Pressy>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}
