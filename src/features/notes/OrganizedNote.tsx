import { Image, Pressable, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { Text } from '@/ui/Text';
import type { Organized } from '../../../supabase/functions/_shared/organize';

type Props = {
  note: Organized;
  /** signed URL per page (index 0 = page 1); null where there is no image */
  pageThumbs: (string | null)[];
  sourceKind: 'images' | 'pdf' | 'text';
  onOpenPage: (page: number) => void;
};

function PageRef({ page, thumb, kind, onPress }: { page: number; thumb: string | null; kind: Props['sourceKind']; onPress: () => void }) {
  const label = kind === 'text' ? 'From your text' : `Page ${page}`;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ alignItems: 'center', gap: 4 }}>
      {thumb && kind === 'images' ? (
        <Image source={{ uri: thumb }} style={{ width: 44, height: 58, borderRadius: 6, backgroundColor: colors.chip, borderWidth: 1, borderColor: colors.line }} resizeMode="cover" />
      ) : (
        <View style={{ width: 44, height: 58, borderRadius: 6, backgroundColor: colors.chip, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 10, color: colors.ash, textAlign: 'center' }}>{kind === 'text' ? 'Text' : `p. ${page}`}</Text>
        </View>
      )}
      {kind !== 'text' ? <Text numeric style={{ fontSize: 10, color: colors.ash }}>{page}</Text> : null}
    </Pressable>
  );
}

/** The AI’s clean outline. Each section shows where it came from; tapping opens that page. */
export function OrganizedNote({ note, pageThumbs, sourceKind, onOpenPage }: Props) {
  return (
    <View style={{ gap: 14 }}>
      <Text variant="h2">{note.title}</Text>
      {note.sections.map((s, i) => (
        <View key={i} style={{ backgroundColor: colors.surface, borderRadius: 22, padding: 18, flexDirection: 'row', gap: 14 }}>
          <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
            <Text style={{ fontSize: 16, fontFamily: font.bold, letterSpacing: -0.3 }}>{s.heading}</Text>
            {s.lines.map((l, k) => (
              <Text key={k} style={{ fontSize: 15, lineHeight: 21, paddingLeft: l.depth * 18, color: l.text === "[couldn't read]" ? colors.ash : colors.ink }}>
                {`– ${l.text}`}
              </Text>
            ))}
          </View>
          <View style={{ gap: 8 }}>
            {(sourceKind === 'text' ? [1] : s.pages).map((p) => (
              <PageRef key={p} page={p} thumb={pageThumbs[p - 1] ?? null} kind={sourceKind} onPress={() => onOpenPage(p)} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
