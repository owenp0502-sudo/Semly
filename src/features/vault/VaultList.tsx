import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { Card } from '@/ui/Card';
import { Icon, type IconName } from '@/ui/icons';
import { Text } from '@/ui/Text';
import { useLayout } from '@/ui/useLayout';
import { classLabel as label, filterFiles, FOLDERS, folderLabel, ownFolders, type VaultClass, type VaultFile, isStuck } from './model';

type Props = {
  classes: VaultClass[];
  files: VaultFile[];
  query: string;
  onAccept: (file: VaultFile, classId: string) => void;
  onOpen: (file: VaultFile) => void;
  onMove: (file: VaultFile) => void;
  onEdit: (file: VaultFile) => void;
  onEditClass: (c: VaultClass) => void;
  onEditFolder: (c: VaultClass, folder: string) => void;
};

function More({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: 52, height: 48, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="more" size={20} strokeWidth={2.4} color={colors.ash} />
    </Pressable>
  );
}

const iconFor = (f: VaultFile): IconName => (f.mime?.startsWith('image/') ? 'camera' : f.mime === 'text/plain' ? 'text' : 'file');

function FileRow({ f, onOpen, onEdit }: { f: VaultFile; onOpen: (f: VaultFile) => void; onEdit: (f: VaultFile) => void }) {
  const note = isStuck(f) ? 'Didn’t finish. Open it to try again.' : f.status === 'processing' ? 'Reading…' : f.topics.slice(0, 3).join(', ');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={f.title}
        onPress={() => onOpen(f)}
        style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingLeft: 16 }}
      >
        <Icon name={iconFor(f)} size={18} color={colors.ash} />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <Text style={{ fontSize: 15, fontFamily: font.medium }} numberOfLines={1}>{f.title}</Text>
          {note ? <Text variant="sub" numberOfLines={1}>{note}</Text> : null}
        </View>
      </Pressable>
      <More label={`Edit ${f.title}`} onPress={() => onEdit(f)} />
    </View>
  );
}

/** Shares classes between two columns so both end at about the same height. */
export function split<T>(list: T[], size: (t: T) => number): [T[], T[]] {
  const sides: [T[], T[]] = [[], []];
  const tall = [0, 0];
  for (const t of list) {
    const k = tall[0] <= tall[1] ? 0 : 1;
    sides[k].push(t);
    tall[k] += size(t);
  }
  return sides;
}

export function VaultList({ classes, files, query, onAccept, onOpen, onMove, onEdit, onEditClass, onEditFolder }: Props) {
  const shown = filterFiles(files, classes, query);
  const { columns } = useLayout();
  const searching = query.trim().length > 0;
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const byId = new Map(classes.map((c) => [c.id, c]));
  const unsorted = shown.filter((f) => !f.class_id || !byId.has(f.class_id));

  if (searching && shown.length === 0) {
    return <Card><Text variant="sub" style={{ fontSize: 14 }}>Nothing matches “{query.trim()}”.</Text></Card>;
  }

  const card = (c: VaultClass) => {
        const mine = shown.filter((f) => f.class_id === c.id);
        if (searching && !mine.length) return null;
        const expanded = searching || (open[c.id] ?? classes.length <= 2);
        return (
          <Card key={c.id} style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${label(c)}, ${mine.length} files`}
              accessibilityState={{ expanded }}
              onPress={() => setOpen((o) => ({ ...o, [c.id]: !expanded }))}
              style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, paddingRight: 0 }}
            >
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="vault" size={17} color={colors.inkText} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text variant="title" style={{ fontSize: 16 }}>{label(c)}</Text>
                {c.code ? <Text variant="sub" numberOfLines={1}>{c.name}</Text> : null}
              </View>
              <Text variant="sub" numberOfLines={1}>{mine.length} {mine.length === 1 ? 'file' : 'files'}</Text>
            </Pressable>
            <More label={`Edit ${label(c)}`} onPress={() => onEditClass(c)} />
            </View>
            {expanded
              ? [...FOLDERS.map((x) => x.key as string), ...ownFolders(mine), 'unsorted'].map((key) => {
                  const inFolder = mine.filter((f) => f.folder === key);
                  if (!inFolder.length) return null;
                  return (
                    <View key={key} style={{ borderTopWidth: 1, borderTopColor: '#ECECEA' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text variant="sub" style={{ flex: 1, paddingLeft: 16, paddingTop: 12, paddingBottom: 2, fontFamily: font.semibold }}>
                          {folderLabel(key)} ({inFolder.length})
                        </Text>
                        {ownFolders([{ folder: key }]).length ? <More label={`Rename folder ${key}`} onPress={() => onEditFolder(c, key)} /> : null}
                      </View>
                      {inFolder.map((f) => <FileRow key={f.id} f={f} onOpen={onOpen} onEdit={onEdit} />)}
                    </View>
                  );
                })
              : null}
            {expanded && !mine.length ? <Text variant="sub" style={{ paddingHorizontal: 16, paddingBottom: 16 }}>Nothing here yet. Add slides or notes and they’ll land here.</Text> : null}
          </Card>
        );
  };

  return (
    <View style={{ gap: 14 }}>
      {unsorted.length ? (
        <View style={{ gap: 10 }}>
          <View style={{ gap: 3, paddingHorizontal: 4 }}>
            <Text variant="title">Needs a place</Text>
            <Text variant="sub" style={{ fontSize: 14, lineHeight: 19 }}>{classes.length ? 'Semly wasn’t sure where these go. Pick a class and folder, or leave them here.' : 'These get a place once you have a class. Upload a syllabus to make one.'}</Text>
          </View>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {unsorted.map((f, k) => {
              const s = f.suggested_class_id ? byId.get(f.suggested_class_id) : undefined;
              return (
                <View key={f.id} style={{ borderTopWidth: k ? 1 : 0, borderTopColor: '#ECECEA' }}>
                  <FileRow f={f} onOpen={onOpen} onEdit={onEdit} />
                  {classes.length ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 14 }}>
                      {s ? <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Is this ${label(s)}?`}
                        onPress={() => onAccept(f, s.id)}
                        style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: colors.ink, justifyContent: 'center' }}
                      >
                        <Text style={{ color: colors.inkText, fontSize: 13, fontFamily: font.semibold }}>Is this {label(s)}?</Text>
                      </Pressable> : null}
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Choose where ${f.title} goes`}
                        onPress={() => onMove(f)}
                        style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: colors.chip, justifyContent: 'center' }}
                      >
                        <Text style={{ fontSize: 13, fontFamily: font.semibold }}>{s ? 'Somewhere else' : 'Choose where it goes'}</Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </Card>
        </View>
      ) : null}

      {columns && classes.length > 1 ? (
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
          {split(classes, (c) => 3 + shown.filter((f) => f.class_id === c.id).length).map((side, n) => <View key={n} style={{ flex: 1, minWidth: 0, gap: 16 }}>{side.map(card)}</View>)}
        </View>
      ) : classes.map(card)}
    </View>
  );
}
