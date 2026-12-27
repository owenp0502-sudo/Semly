import { useState } from 'react';
import { Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { select } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { Rise } from '@/ui/motion';
import { Text } from '@/ui/Text';
import { useLayout } from '@/ui/useLayout';
import { AI_NAME } from '@/features/ask/ai';
import { classLabel, FOLDERS, MAX_FOLDER, ownFolders, toFolder, whereLabel, type VaultClass, type VaultFile } from './model';

/** Where something is stored. `auto` hands the whole decision to Semly (only before an upload). */
export type Place = { class_id: string | null; folder: string; auto?: boolean };

type Props = {
  title: string;
  /** The button that confirms, such as "Move here". */
  action: string;
  classes: VaultClass[];
  files: VaultFile[];
  value: Place;
  /** Before an upload: offers "Semly decides", and lets Semly pick the folder. */
  allowAuto?: boolean;
  /** A scanned syllabus: its deadlines don't move with it. */
  syllabusOf?: string | null;
  onSave: (p: Place) => void;
  onClose: () => void;
};

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={() => { select(); onPress(); }}
      style={{ minHeight: 44, maxWidth: '100%', paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', backgroundColor: on ? colors.ink : colors.chip }}
    >
      <Text numberOfLines={1} style={{ fontSize: 14, fontFamily: font.semibold, color: on ? colors.inkText : colors.ink }}>{label}</Text>
    </Pressable>
  );
}

const Row = ({ children, label }: { children: React.ReactNode; label: string }) => (
  <View style={{ gap: 10 }}>
    <Text variant="label">{label}</Text>
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
  </View>
);

/** Picks the class and folder a file is stored in, and says what that changes. */
export function SortSheet({ title, action, classes, files, value, allowAuto, syllabusOf, onSave, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { wide } = useLayout();
  const [place, setPlace] = useState<Place>(value);
  const [made, setMade] = useState<string[]>([]);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');

  const own = [...new Set([...ownFolders(files), ...made])];
  const same = place.class_id === value.class_id && place.folder === value.folder && !!place.auto === !!value.auto;
  // A file that already has a class needs a real folder; "Semly picks" only exists before a scan
  const pickClass = (id: string) => setPlace((p) => ({ class_id: id, folder: allowAuto || p.folder !== 'unsorted' ? p.folder : 'notes' }));

  function addFolder() {
    const f = toFolder(name, own);
    if (!f) return;
    if (!FOLDERS.some((b) => b.key === f) && !own.includes(f)) setMade((m) => [...m, f]);
    setPlace((p) => ({ ...p, folder: f }));
    setNaming(false);
    setName('');
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: wide ? 'center' : 'flex-end', alignItems: 'center' }}>
        <Pressable accessibilityLabel="Close without changing" onPress={onClose} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' }} />
        <Rise distance={24} style={{ width: '100%', maxWidth: 520, maxHeight: '90%' }}>
          <View accessibilityViewIsModal style={{ maxHeight: '100%', backgroundColor: colors.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32, borderBottomLeftRadius: wide ? 32 : 0, borderBottomRightRadius: wide ? 32 : 0, overflow: 'hidden' }}>
            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ padding: 22, paddingBottom: 12, gap: 22 }} keyboardShouldPersistTaps="handled">
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                <Text accessibilityRole="header" numberOfLines={3} style={{ flex: 1, minWidth: 0, fontFamily: font.bold, fontSize: 24, lineHeight: 28, letterSpacing: -0.8 }}>{title}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Cancel" onPress={onClose} style={{ width: 44, height: 44, marginTop: -8, marginRight: -8, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="close" size={20} />
                </Pressable>
              </View>

              <Row label="Class">
                {allowAuto ? <Chip label="Semly decides" on={!!place.auto} onPress={() => setPlace({ class_id: null, folder: 'unsorted', auto: true })} /> : null}
                {classes.map((c) => <Chip key={c.id} label={classLabel(c)} on={!place.auto && place.class_id === c.id} onPress={() => pickClass(c.id)} />)}
                {allowAuto ? null : <Chip label="Unsorted" on={!place.class_id} onPress={() => setPlace({ class_id: null, folder: 'unsorted' })} />}
              </Row>
              {classes.length ? null : <Text variant="sub" style={{ marginTop: -10, fontSize: 14, lineHeight: 20 }}>Your classes show up here once you add a syllabus.</Text>}

              {place.class_id ? (
                <Row label="Folder">
                  {allowAuto ? <Chip label="Semly picks" on={place.folder === 'unsorted'} onPress={() => setPlace((p) => ({ ...p, folder: 'unsorted' }))} /> : null}
                  {FOLDERS.map((f) => <Chip key={f.key} label={f.label} on={place.folder === f.key} onPress={() => setPlace((p) => ({ ...p, folder: f.key }))} />)}
                  {own.map((f) => <Chip key={f} label={f} on={place.folder === f} onPress={() => setPlace((p) => ({ ...p, folder: f }))} />)}
                  {naming ? (
                    <View style={{ flexDirection: 'row', gap: 8, width: '100%' }}>
                      <TextInput
                        autoFocus accessibilityLabel="New folder name" value={name} onChangeText={setName} onSubmitEditing={addFolder} maxLength={MAX_FOLDER} placeholder="Folder name" placeholderTextColor={colors.ash}
                        style={{ flex: 1, minWidth: 0, minHeight: 48, borderRadius: 24, paddingHorizontal: 18, backgroundColor: colors.paper, fontSize: 16, fontFamily: font.regular, color: colors.ink }}
                      />
                      <Button label="Add" onPress={addFolder} disabled={!toFolder(name, own)} style={{ minHeight: 48 }} />
                    </View>
                  ) : (
                    <Pressable accessibilityRole="button" accessibilityLabel="New folder" onPress={() => setNaming(true)}
                      style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.mist, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Icon name="plus" size={14} />
                      <Text style={{ fontSize: 14, fontFamily: font.semibold }}>New folder</Text>
                    </Pressable>
                  )}
                </Row>
              ) : null}

              <View style={{ backgroundColor: colors.paper, borderRadius: 20, padding: 16, flexDirection: 'row', gap: 12 }}>
                <Icon name="book" size={18} />
                <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
                  <Text style={{ fontSize: 14, lineHeight: 20 }}>
                    <Text style={{ fontSize: 14, lineHeight: 20, fontFamily: font.semibold }}>This is what {AI_NAME}, your tutor, learns from. </Text>
                    {AI_NAME}’s answers, your study guides, and tutoring when it arrives, use the files in each class. {allowAuto ? 'Where this goes' : 'Moving a file'} can change what they tell you.
                  </Text>
                  {syllabusOf ? <Text variant="sub" style={{ fontSize: 13, lineHeight: 19 }}>Deadlines from this syllabus stay in {syllabusOf}.</Text> : null}
                </View>
              </View>
            </ScrollView>
            <View style={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: 20 + insets.bottom }}>
              <Button label={same ? action : `${action}: ${place.auto ? 'Semly decides' : whereLabel(place, classes)}`} disabled={same} onPress={() => onSave(place)} />
            </View>
          </View>
        </Rise>
      </View>
    </Modal>
  );
}
