import { Image, Pressable, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { Text } from '@/ui/Text';
import { isStudyNote, type Block, type Organized, type Ref, type StudyNote } from '../../../supabase/functions/_shared/organize';
import { Crop } from './Crop';

export type NoteSource = { title: string; /** signed URL per page (index 0 = page 1); null where there is no image */ thumbs: (string | null)[]; kind: 'images' | 'pdf' | 'text' };
export type NoteSources = Record<string, NoteSource>;

type Props = { note: Organized | StudyNote; sources: NoteSources; onOpenPage: (source: string, page: number) => void };

function refLabel(key: string, page: number, src: NoteSource | undefined): string {
  const kind = src?.kind ?? 'text';
  if (key === 'A') return kind === 'text' ? 'From your text' : `Page ${page}`;
  const title = src?.title ?? 'Another file';
  return kind === 'text' ? `From ${title}` : `${title}, p. ${page}`;
}

/** A small picture of the page a piece came from. Tapping opens that page. */
function RefThumb({ source, page, sources, onOpen }: { source: string; page: number; sources: NoteSources; onOpen: Props['onOpenPage'] }) {
  const src = sources[source];
  const label = refLabel(source, page, src);
  const thumb = src?.kind === 'images' ? src.thumbs[page - 1] ?? null : null;
  const other = source !== 'A';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => onOpen(source, page)} style={{ alignItems: 'center', gap: 3, width: 52 }}>
      {thumb ? (
        <Image source={{ uri: thumb }} style={{ width: 38, height: 50, borderRadius: 6, backgroundColor: colors.chip, borderWidth: 1, borderColor: colors.line }} resizeMode="cover" />
      ) : (
        <View style={{ width: 38, height: 50, borderRadius: 6, backgroundColor: other ? colors.ink : colors.chip, borderWidth: 1, borderColor: other ? colors.ink : colors.line, alignItems: 'center', justifyContent: 'center' }}>
          <Text numeric style={{ fontSize: 10, color: other ? colors.inkText : colors.ash, textAlign: 'center' }}>{src?.kind === 'text' ? 'Text' : `p. ${page}`}</Text>
        </View>
      )}
      <Text numberOfLines={1} style={{ fontSize: 10, color: colors.ash, maxWidth: 52 }}>{other ? src?.title ?? 'File' : src?.kind === 'text' ? 'Yours' : `${page}`}</Text>
    </Pressable>
  );
}

const key = (r: Ref) => `${r.source}:${r.page}`;
function blockRefs(b: Block): Ref[] {
  const all = b.type === 'table' ? b.rows.map((r) => r.ref) : b.type === 'steps' ? b.items.map((i) => i.ref) : [b.ref];
  return all.filter((r, i) => all.findIndex((x) => key(x) === key(r)) === i).slice(0, 3);
}

function BlockBody({ b, sources, onOpen }: { b: Block; sources: NoteSources; onOpen: Props['onOpenPage'] }) {
  switch (b.type) {
    case 'point':
      return <Text style={{ fontSize: 15, lineHeight: 21, paddingLeft: b.depth * 18 }}>{`– ${b.text}`}</Text>;
    case 'term':
      return (
        <View style={{ backgroundColor: colors.paper, borderRadius: 14, padding: 12, gap: 2 }}>
          <Text style={{ fontSize: 15, fontFamily: font.bold }}>{b.term}</Text>
          <Text style={{ fontSize: 15, lineHeight: 21 }}>{b.definition}</Text>
        </View>
      );
    case 'example':
      return (
        <View style={{ borderLeftWidth: 3, borderLeftColor: colors.ink, paddingLeft: 12, paddingVertical: 2, gap: 2 }}>
          <Text style={{ fontSize: 12, fontFamily: font.semibold, color: colors.ash }}>Example</Text>
          <Text style={{ fontSize: 15, lineHeight: 21 }}>{b.text}</Text>
        </View>
      );
    case 'figure': {
      const src = sources[b.ref.source];
      const title = b.ref.source === 'A' ? 'your note' : src?.title ?? 'another file';
      return (
        <View style={{ gap: 6 }}>
          <Crop uri={src?.thumbs[b.ref.page - 1] ?? null} box={b.box} label={`${b.caption}, cropped from page ${b.ref.page} of ${b.ref.source === 'A' ? sources.A?.title ?? title : title}`} onPress={() => onOpen(b.ref.source, b.ref.page)} />
          <Text variant="sub" style={{ fontSize: 13 }}>{b.caption}</Text>
        </View>
      );
    }
    case 'table':
      return (
        <View style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 12, overflow: 'hidden' }}>
          {[b.columns, ...b.rows.map((r) => r.cells)].map((cells, i) => (
            <View key={i} style={{ flexDirection: 'row', borderTopWidth: i ? 1 : 0, borderTopColor: colors.line, backgroundColor: i ? colors.surface : colors.paper }}>
              {b.columns.map((_, c) => (
                <Text key={c} style={{ flex: 1, padding: 10, fontSize: 14, lineHeight: 19, fontFamily: i ? font.regular : font.semibold }}>{cells[c] ?? ''}</Text>
              ))}
            </View>
          ))}
        </View>
      );
    case 'steps':
      return (
        <View style={{ gap: 6 }}>
          {b.items.map((it, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
              <Text numeric style={{ fontSize: 15, lineHeight: 21, fontFamily: font.semibold, width: 22 }}>{`${i + 1}.`}</Text>
              <Text style={{ flex: 1, fontSize: 15, lineHeight: 21 }}>{it.text}</Text>
            </View>
          ))}
        </View>
      );
  }
}

function StudyView({ note, sources, onOpenPage }: { note: StudyNote; sources: NoteSources; onOpenPage: Props['onOpenPage'] }) {
  return (
    <View style={{ gap: 14 }}>
      <Text variant="h2">{note.title}</Text>
      {note.summary.length ? (
        <View style={{ backgroundColor: colors.ink, borderRadius: 22, padding: 18, gap: 10 }}>
          {note.summary.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
              <Text style={{ flex: 1, fontSize: 17, lineHeight: 24, color: colors.inkText, fontFamily: font.medium }}>{s.text}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={refLabel(s.ref.source, s.ref.page, sources[s.ref.source])} onPress={() => onOpenPage(s.ref.source, s.ref.page)} hitSlop={10}>
                <Text numeric style={{ fontSize: 11, color: colors.inkMuted, paddingTop: 5 }}>{s.ref.source === 'A' ? `p. ${s.ref.page}` : `${sources[s.ref.source]?.title ?? 'File'} p. ${s.ref.page}`}</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      {note.sections.map((s, i) => (
        <View key={i} style={{ backgroundColor: colors.surface, borderRadius: 22, padding: 18, gap: 12 }}>
          <Text style={{ fontSize: 17, fontFamily: font.bold, letterSpacing: -0.3 }}>{s.heading}</Text>
          {s.blocks.map((b, k) => {
            const refs = blockRefs(b);
            const prev = k ? blockRefs(s.blocks[k - 1]) : [];
            // A page picture shows once per run of pieces from the same page
            const fresh = refs.filter((r) => !prev.some((p) => key(p) === key(r)));
            const next = k + 1 < s.blocks.length ? blockRefs(s.blocks[k + 1]).filter((r) => !refs.some((p) => key(p) === key(r))) : [];
            // The page picture hangs beside its run of pieces; a row only grows to fit it when the next row starts a new page
            return (
              <View key={k} style={{ paddingRight: 64, minHeight: fresh.length && (next.length || k === s.blocks.length - 1) ? fresh.length * 74 : 0 }}>
                <BlockBody b={b} sources={sources} onOpen={onOpenPage} />
                <View style={{ position: 'absolute', right: 0, top: 0, width: 52, gap: 6 }}>
                  {fresh.map((r) => <RefThumb key={key(r)} source={r.source} page={r.page} sources={sources} onOpen={onOpenPage} />)}
                </View>
              </View>
            );
          })}
        </View>
      ))}
      {note.dropped > 0 ? (
        <Text variant="sub" style={{ fontSize: 13, paddingHorizontal: 4 }}>
          {note.dropped === 1 ? '1 part left out because Semly couldn’t find it in your files.' : `${note.dropped} parts left out because Semly couldn’t find them in your files.`}
        </Text>
      ) : null}
    </View>
  );
}

/** The first kind of organized note: a plain outline with page links per section. */
function OutlineView({ note, sources, onOpenPage }: { note: Organized; sources: NoteSources; onOpenPage: Props['onOpenPage'] }) {
  const kind = sources.A?.kind ?? 'text';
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
            {(kind === 'text' ? [1] : s.pages).map((p) => <RefThumb key={p} source="A" page={p} sources={sources} onOpen={onOpenPage} />)}
          </View>
        </View>
      ))}
    </View>
  );
}

export function OrganizedNote({ note, sources, onOpenPage }: Props) {
  return isStudyNote(note) ? <StudyView note={note} sources={sources} onOpenPage={onOpenPage} /> : <OutlineView note={note as Organized} sources={sources} onOpenPage={onOpenPage} />;
}
