import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { success } from '@/ui/haptics';
import { Icon, type IconName } from '@/ui/icons';
import { Pressy, Rise } from '@/ui/motion';
import { Text } from '@/ui/Text';
import { useAuth } from '@/features/auth/AuthProvider';
import { organizeFile, organizeMessage, shouldAutoOrganize } from '@/features/notes/organizeActions';
import { whereLabel } from '@/features/vault/model';
import { SortSheet, type Place } from '@/features/vault/SortSheet';
import { useMover } from '@/features/vault/useMover';
import { KINDS } from '@/features/vault/Coverage';
import { useVault } from '@/features/vault/useVault';
import { messageFor } from './messages';
import { CountUp, ORGANIZE_STEPS, ScanPanel } from './ScanPanel';
import { ACCEPTED, addUpload, runIngest, type AddInput, type AddOutcome, type PickedFile } from './upload';

type Phase = { kind: 'choose' } | { kind: 'paste' } | { kind: 'working'; label: string; preview?: string; steps?: string[] } | { kind: 'done'; fileId?: string; outcome: AddOutcome };

const SEMLY: Place = { class_id: null, folder: 'unsorted', auto: true };

function Choice({ icon, title, body, onPress, dark, wide }: { icon: IconName; title: string; body: string; onPress: () => void; dark?: boolean; wide?: boolean }) {
  const fg = dark ? colors.inkText : colors.ink;
  return (
    <Pressy
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      outerStyle={{ flexBasis: wide ? '100%' : '46%', flexGrow: 1 }}
      style={{ flexGrow: 1, minHeight: wide ? 150 : 150, backgroundColor: dark ? colors.ink : colors.surface, borderRadius: 26, padding: 20, justifyContent: 'space-between', gap: 18 }}
    >
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: dark ? '#262625' : colors.chip, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={22} color={fg} />
      </View>
      <View style={{ gap: 4 }}>
        <Text style={{ fontFamily: font.bold, fontSize: wide ? 22 : 18, letterSpacing: -0.5, color: fg }}>{title}</Text>
        <Text style={{ fontSize: 13, lineHeight: 18, color: dark ? colors.inkMuted : colors.ash }}>{body}</Text>
      </View>
    </Pressy>
  );
}

function Found({ lines }: { lines: string[] }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (shown >= lines.length) return;
    const t = setTimeout(() => setShown((n) => n + 1), 350);
    return () => clearTimeout(t);
  }, [shown, lines.length]);
  return (
    <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
      {lines.slice(0, shown).map((l, i) => (
        <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 18, borderTopWidth: i ? 1 : 0, borderTopColor: '#ECECEA' }}>
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={12} color={colors.inkText} strokeWidth={3.2} />
          </View>
          <Text style={{ flex: 1, fontSize: 15, fontFamily: font.semibold }}>{l}</Text>
        </View>
      ))}
    </Card>
  );
}

export function AddFlow() {
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<Phase>({ kind: 'choose' });
  const [text, setText] = useState('');
  const { profile } = useAuth();
  const v = useVault();
  const [place, setPlace] = useState<Place>(SEMLY);
  const [choosing, setChoosing] = useState(false);
  const mover = useMover({
    classes: v.classes,
    files: v.files,
    onChanged: (m) => {
      if (m) setPhase((p) => (p.kind === 'done' && typeof p.outcome !== 'string' && p.outcome.status === 'filed' ? { ...p, outcome: { ...p.outcome, classId: m.to.class_id, folder: m.to.folder } } : p));
      v.refresh();
    },
  });
  const [organizeNote, setOrganizeNote] = useState<string | null>(null);

  async function organizeAndOpen(fileId: string) {
    setPhase({ kind: 'working', label: 'Organizing your note…', steps: ORGANIZE_STEPS });
    const r = await organizeFile(fileId);
    if (r.status === 'ready') router.replace(`/file/${fileId}`);
    else {
      setOrganizeNote(organizeMessage(r));
      setPhase({ kind: 'done', fileId, outcome: { status: 'filed', classId: null, suggestedClassId: null, folder: 'notes', title: '', suggestions: 0 } });
    }
  }

  async function run(input: AddInput, label: string, preview?: string) {
    setOrganizeNote(null);
    setPhase({ kind: 'working', label, preview });
    const { fileId, result } = await addUpload(input, place.class_id ? { class_id: place.class_id, folder: place.folder } : null);
    v.refresh();
    if (typeof result !== 'string' && result.status !== 'failed') setText(''); // kept only when it has to be tried again
    if (typeof result !== 'string' && result.status !== 'failed') success();
    if (fileId && shouldAutoOrganize(profile, result)) return organizeAndOpen(fileId);
    setPhase({ kind: 'done', fileId, outcome: result });
  }

  async function pickPhotos() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 10, quality: 0.8 });
    if (r.canceled || !r.assets.length) return;
    const files: PickedFile[] = r.assets.map((a, i) => ({
      uri: a.uri,
      name: a.fileName ?? `photo-${i + 1}.jpg`,
      mime: a.mimeType ?? 'image/jpeg',
      size: a.fileSize ?? 0,
    }));
    run({ kind: 'files', files }, files.length > 1 ? `Reading ${files.length} pages…` : 'Reading your photo…', files[0].uri);
  }

  async function pickFile() {
    const r = await DocumentPicker.getDocumentAsync({ type: ACCEPTED, multiple: false, copyToCacheDirectory: true });
    if (r.canceled || !r.assets.length) return;
    const a = r.assets[0];
    run({ kind: 'files', files: [{ uri: a.uri, name: a.name, mime: a.mimeType ?? 'application/octet-stream', size: a.size ?? 0 }] }, `Reading ${a.name}…`);
  }

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  /** Where the next upload goes: Semly's call unless the student makes it theirs. */
  const where = (
    <Pressable accessibilityRole="button" accessibilityLabel={`Where it goes: ${place.auto ? 'Semly decides' : whereLabel(place, v.classes)}. Change`} onPress={() => setChoosing(true)}
      style={{ width: '100%', minHeight: 68, borderRadius: 26, backgroundColor: colors.surface, paddingVertical: 12, paddingLeft: 20, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <Icon name="vault" size={20} />
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <Text variant="sub">Where it goes</Text>
        <Text numberOfLines={1} style={{ fontSize: 15, fontFamily: font.semibold }}>{place.auto ? 'Semly decides' : whereLabel(place, v.classes)}</Text>
      </View>
      <View style={{ minHeight: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: colors.chip }}><Text style={{ fontSize: 14, fontFamily: font.semibold }}>Change</Text></View>
    </Pressable>
  );

  const body = (() => {
    switch (phase.kind) {
      case 'choose':
        return (
          <Rise style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Choice icon="camera" title="Photos" body="Snap or pick pages. Several photos become one document." onPress={pickPhotos} dark wide />
            <Choice icon="file" title="A file" body="PDF, Word or text, up to 20 MB." onPress={pickFile} />
            <Choice icon="text" title="Paste text" body="From Canvas, an email or your notes." onPress={() => setPhase({ kind: 'paste' })} />
            {where}
            <View style={{ width: '100%', paddingHorizontal: 4, paddingTop: 10, gap: 12 }}>
              <Text variant="title">The more it has, the more it can do</Text>
              {KINDS.map((k) => (
                <View key={k.key} style={{ flexDirection: 'row', gap: 12 }}>
                  <Icon name={k.icon} size={18} />
                  <Text style={{ flex: 1, fontSize: 15, lineHeight: 21 }}><Text style={{ fontSize: 15, fontFamily: font.semibold }}>{k.label}.</Text> {k.gets}</Text>
                </View>
              ))}
            </View>
          </Rise>
        );
      case 'paste':
        return (
          <View style={{ gap: 12 }}>
            <TextInput
              accessibilityLabel="Text to upload"
              value={text}
              onChangeText={setText}
              multiline
              placeholder="A syllabus, lecture notes, an assignment, a Canvas announcement…"
              placeholderTextColor={colors.ash}
              style={{ minHeight: 240, padding: 16, borderRadius: 18, backgroundColor: colors.surface, fontSize: 15, lineHeight: 21, fontFamily: font.regular, color: colors.ink, textAlignVertical: 'top' }}
            />
            {where}
            <Button label="Upload this text" disabled={text.trim().length < 20} onPress={() => run({ kind: 'text', text }, 'Reading your text…')} />
            <Button label="Back" variant="ghost" onPress={() => setPhase({ kind: 'choose' })} />
          </View>
        );
      case 'working':
        return <ScanPanel label={phase.label} preview={phase.preview} steps={phase.steps} />;
      case 'done': {
        const o = phase.outcome;
        const m = messageFor(o);
        if (typeof o !== 'string' && o.status === 'ready') {
          const lines = [
            'Class added',
            ...(o.found?.categories ? [`How you’re graded: ${o.found.categories} parts`] : []),
            ...(o.found?.policies ? [`${o.found.policies} rules worth knowing`] : []),
            ...(o.found?.professor ? ['Professor and office hours'] : []),
          ];
          return (
            <View style={{ gap: 14 }}>
              <Rise>
                <View style={{ backgroundColor: colors.ink, borderRadius: 28, padding: 24, gap: 2 }}>
                  <CountUp to={o.itemCount} style={{ color: colors.inkText, fontFamily: font.bold, fontSize: 72, lineHeight: 74, letterSpacing: -3 }} />
                  <Text style={{ color: colors.inkText, fontFamily: font.semibold, fontSize: 20, letterSpacing: -0.4 }}>{o.itemCount === 1 ? 'deadline found' : 'deadlines found'}</Text>
                  <Text style={{ color: colors.inkMuted, fontSize: 14, marginTop: 6 }}>Every one is on your semester and in your calendar link.</Text>
                </View>
              </Rise>
              <Found lines={lines} />
              {o.needsConfirmation > 0 ? (
                <View style={{ borderWidth: 1.5, borderColor: colors.ink, borderRadius: 22, padding: 18, gap: 6 }}>
                  <Text variant="title" style={{ fontSize: 16 }}>Check {o.needsConfirmation} {o.needsConfirmation === 1 ? 'thing' : 'things'}</Text>
                  <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>Some dates weren’t exact in the syllabus. Confirm them so your calendar stays right.</Text>
                </View>
              ) : null}
              <Card style={{ gap: 6 }}>
                <Text variant="title" style={{ fontSize: 17 }}>Now give Sem something to teach from</Text>
                <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>So far it knows this class’s dates and rules. Upload slides, notes or old quizzes and it can answer questions, build study guides and quiz you.</Text>
              </Card>
              <Button label="Upload slides or notes" onPress={() => setPhase({ kind: 'choose' })} />
              <Button label="See my semester" variant="ghost" onPress={() => router.replace('/semester')} />
            </View>
          );
        }
        if (typeof o !== 'string' && o.status === 'filed') {
          if (organizeNote && phase.fileId)
            return (
              <View style={{ gap: 14 }}>
                <Card><Text variant="title" accessibilityRole="alert">Your note is saved</Text><Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>{organizeNote}</Text></Card>
                <Button label="Try again" onPress={() => organizeAndOpen(phase.fileId!)} />
                <Button label="Open the note" variant="ghost" onPress={() => router.replace(`/file/${phase.fileId}`)} />
              </View>
            );
          const saved = v.files.find((f) => f.id === phase.fileId);
          const isNote = o.folder === 'notes' && !!phase.fileId;
          return (
            <View style={{ gap: 14 }}>
              <Found lines={[m.title]} />
              <Text variant="sub" style={{ fontSize: 14, lineHeight: 20, paddingHorizontal: 4 }}>{m.body}</Text>
              {saved ? (
                <View style={{ backgroundColor: colors.surface, borderRadius: 26, padding: 18, gap: 14 }}>
                  <View style={{ gap: 2 }}>
                    <Text variant="sub">Stored in</Text>
                    <Text style={{ fontSize: 17, fontFamily: font.semibold, letterSpacing: -0.3 }}>{whereLabel(saved, v.classes)}</Text>
                  </View>
                  <Button label={saved.class_id ? 'Not right? Move it' : 'Choose where it goes'} variant={saved.class_id ? 'secondary' : 'primary'} onPress={() => mover.move(saved)} style={{ alignSelf: 'flex-start', minHeight: 44 }} />
                </View>
              ) : null}
              {isNote ? (
                <>
                  <Card style={{ gap: 6 }}>
                    <Text variant="title" style={{ fontSize: 16 }}>Want it organized?</Text>
                    <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>Semly can turn it into a study guide, checked against your own files and linked to the pages it came from. Your original stays as it is.</Text>
                  </Card>
                  <Button label="Organize it for me" onPress={() => organizeAndOpen(phase.fileId!)} />
                  <Button label="Keep my version" variant="secondary" onPress={() => router.replace(`/file/${phase.fileId}`)} />
                </>
              ) : (
                <Button label="Open my vault" onPress={() => router.replace('/vault')} />
              )}
              <Button label="Upload another" variant="ghost" onPress={() => setPhase({ kind: 'choose' })} />
            </View>
          );
        }
        return (
          <View style={{ gap: 14 }}>
            <Card>
              <Text variant="title" accessibilityRole="alert">{m.title}</Text>
              <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>{m.body}</Text>
            </Card>
            {m.retry && phase.fileId ? (
              <Button
                label="Try again"
                onPress={async () => {
                  const id = phase.fileId!;
                  setPhase({ kind: 'working', label: 'Trying again…' });
                  setPhase({ kind: 'done', fileId: id, outcome: await runIngest(id) });
                }}
              />
            ) : null}
            <Button label="Upload something else" variant={m.retry ? 'ghost' : 'primary'} onPress={() => setPhase({ kind: 'choose' })} />
          </View>
        );
      }
    }
  })();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ paddingTop: 20 + insets.top, paddingBottom: 32 + insets.bottom, paddingHorizontal: 16, gap: 22, width: '100%', maxWidth: 560, alignSelf: 'center' }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" size={22} />
        </Pressable>
      </View>
      {phase.kind === 'choose' || phase.kind === 'paste' ? (
        <View style={{ gap: 10, paddingHorizontal: 4 }}>
          <Text variant="display" accessibilityRole="header" style={{ fontSize: 36, lineHeight: 38, letterSpacing: -1.4 }}>Upload anything.{'\n'}Semly sorts it out.</Text>
          <Text variant="sub" style={{ fontSize: 15 }}>Syllabi, slides, notes and assignments all go in the same place.</Text>
        </View>
      ) : phase.kind === 'working' ? (
        <Text variant="h1" accessibilityRole="header" style={{ paddingHorizontal: 4 }}>Reading it now</Text>
      ) : null}
      {body}
      {mover.sheet}
      {choosing ? (
        <SortSheet title="Where should this go?" action="Use" classes={v.classes} files={v.files} value={place} allowAuto
          onSave={(p) => { setPlace(p); setChoosing(false); }} onClose={() => setChoosing(false)} />
      ) : null}
    </ScrollView>
  );
}
