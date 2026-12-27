import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { messageFor } from '@/features/add/messages';
import { runIngest } from '@/features/add/upload';
import { OrganizedNote, type NoteSources } from '@/features/notes/OrganizedNote';
import { sourceKind as kindOf } from '@/features/notes/sourceKind';
import { deleteOrganized, organizeFile, organizeMessage } from '@/features/notes/organizeActions';
import { PageViewer } from '@/features/notes/PageViewer';
import { deleteFile, renameFile } from '@/features/vault/fileActions';
import { isStudyNote, toOutline, type Organized, type StudyNote } from '../../../supabase/functions/_shared/organize';
import { classLabel, whereLabel, type VaultClass, type VaultFile } from '@/features/vault/model';
import { useMover } from '@/features/vault/useMover';
import { supabase } from '@/lib/supabase';
import { colors, font } from '@/theme/tokens';
import { BackLink } from '@/ui/BackLink';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/icons';
import { PageSkeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';

type Full = VaultFile & { text: string | null; error: string | null };

export default function FilePage() {
  const { id, page: pageParam } = useLocalSearchParams<{ id: string; page?: string }>();
  const insets = useSafeAreaInsets();
  const [file, setFile] = useState<Full | null>(null);
  const [classes, setClasses] = useState<VaultClass[]>([]);
  const [siblings, setSiblings] = useState<VaultFile[]>([]);
  const [madeIn, setMadeIn] = useState<string | null>(null);
  const [urls, setUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [note, setNote] = useState<Organized | StudyNote | null>(null);
  const [others, setOthers] = useState<Record<string, { id: string; title: string; kind: 'images' | 'pdf' | 'text'; urls: string[]; original: string | null }>>({});
  const [original, setOriginal] = useState<string | null>(null);
  const [tab, setTab] = useState<'organized' | 'original'>('organized');
  const [organizing, setOrganizing] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [viewer, setViewer] = useState<{ urls: string[]; page: number } | null>(null);

  async function load() {
    const [f, c, nv, all] = await Promise.all([
      supabase.from('files').select('*').eq('id', id).maybeSingle(),
      supabase.from('classes').select('id, code, name').order('code'),
      supabase.from('note_versions').select('title, sections, sources').eq('file_id', id).maybeSingle(),
      supabase.from('files').select('folder'), // only for the folders the student has made
    ]);
    setSiblings((all.data as VaultFile[]) ?? []);
    const v = nv.data as { title: string; sections: unknown; sources?: Record<string, string> } | null;
    setNote(!v ? null : isStudyNote(v.sections) ? v.sections : ({ title: v.title, sections: v.sections } as Organized));
    loadOthers(v?.sources ?? {});
    const row = f.data as Full | null;
    setFile(row);
    setTitle(row?.title ?? '');
    setClasses((c.data as VaultClass[]) ?? []);
    setLoading(false);
    if (row) {
      const s = await signed(row);
      setUrls(s.urls);
      setOriginal(s.original);
    }
  }

  /** Signed links to a file's pages and to the file itself. */
  async function signed(f: { page_paths: string[] | null; storage_path: string | null }) {
    const paths = [...(f.page_paths ?? []), ...(f.storage_path ? [f.storage_path] : [])];
    if (!paths.length) return { urls: [] as string[], original: null };
    const { data } = await supabase.storage.from('vault').createSignedUrls(paths, 3600);
    const links = (data ?? []).map((d) => d.signedUrl ?? '');
    const n = f.page_paths?.length ?? 0;
    return { urls: (n ? links.slice(0, n) : links.slice(0, 1)).filter(Boolean), original: links[links.length - 1] || null };
  }

  /** The other class files a study note cites (B, C). */
  async function loadOthers(map: Record<string, string>) {
    const entries = Object.entries(map).filter(([k]) => k !== 'A');
    if (!entries.length) return setOthers({});
    const { data } = await supabase.from('files').select('id, title, mime, page_paths, storage_path').in('id', entries.map(([, v]) => v));
    const out: typeof others = {};
    for (const [k, fid] of entries) {
      const f = (data ?? []).find((d) => d.id === fid);
      if (!f) continue; // deleted since; its pieces still show, labelled as another file
      const s = await signed(f);
      out[k] = { id: f.id, title: f.title ?? 'Untitled', kind: kindOf(f), urls: s.urls, original: s.original };
    }
    setOthers(out);
  }

  useEffect(() => {
    if (id) load();
  }, [id]);

  // Arriving from a citation: go straight to that page, or to the original text
  const jumped = useRef(false);
  useEffect(() => {
    const n = Number(pageParam);
    if (jumped.current || !file || !Number.isInteger(n) || n < 1) return;
    if (kindOf(file) !== 'images') {
      jumped.current = true;
      setTab('original');
    } else if (urls.length) {
      jumped.current = true;
      setTab('original');
      if (n <= urls.length) setViewer({ urls, page: n });
    }
  }, [pageParam, file, urls]);

  const mover = useMover({
    classes,
    files: siblings,
    onChanged: (m) => {
      // A study guide made from the old class's files stays as it is until it's redone
      if (m && note) setMadeIn((was) => { const from = was ?? m.file.class_id ?? 'none'; return (m.to.class_id ?? 'none') === from ? null : from; });
      load();
    },
  });

  const back = () => (router.canGoBack() ? router.back() : router.replace('/vault'));
  const sourceKind = file ? kindOf(file) : 'text';
  const isImage = sourceKind === 'images';
  const sources: NoteSources = {
    A: { title: file?.title ?? 'Your note', thumbs: isImage ? urls : [], kind: sourceKind },
    ...Object.fromEntries(Object.entries(others).map(([k, o]) => [k, { title: o.title, thumbs: o.kind === 'images' ? o.urls : [], kind: o.kind }])),
  };
  const showOriginal = !note || tab === 'original';

  async function retry() {
    if (!file) return;
    setRetrying(true);
    setNotice(null);
    const r = await runIngest(file.id);
    setRetrying(false);
    if (r.status === 'ready') router.replace(`/class/${r.classId}`);
    else {
      if (r.status === 'failed') setNotice(messageFor(r).body);
      load();
    }
  }

  async function organize() {
    if (!file) return;
    setOrganizing(true);
    setNotice(null);
    const r = await organizeFile(file.id);
    setOrganizing(false);
    if (r.status === 'ready') {
      setTab('organized');
      setMadeIn(null);
      load();
    } else setNotice(organizeMessage(r));
  }

  function openPage(key: string, p: number) {
    if (key === 'A') {
      if (sourceKind === 'images') setViewer({ urls, page: p });
      else if (sourceKind === 'pdf' && original) Linking.openURL(`${original}#page=${p}`);
      else setTab('original');
      return;
    }
    const o = others[key];
    if (!o) return;
    if (o.kind === 'images') setViewer({ urls: o.urls, page: p });
    else if (o.kind === 'pdf' && o.original) Linking.openURL(`${o.original}#page=${p}`);
    else router.push({ pathname: '/file/[id]', params: { id: o.id } });
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={{ paddingTop: 16 + insets.top, paddingBottom: 40 + insets.bottom, paddingHorizontal: 16, gap: 18, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
      <BackLink label="Vault" fallback="/vault" />

      {loading ? <PageSkeleton /> : !file ? (
        <Card><Text variant="title">This file isn’t here anymore</Text></Card>
      ) : (
        <>
          <TextInput
            accessibilityLabel="File name"
            value={title}
            onChangeText={setTitle}
            onBlur={async () => { if (title.trim() && title.trim() !== file.title) { await renameFile(file.id, title); setNotice('Renamed'); } }}
            style={{ fontSize: 30, lineHeight: 34, fontFamily: font.bold, letterSpacing: -1, color: colors.ink, paddingHorizontal: 4, minHeight: 44 }}
          />
          <Pressable accessibilityRole="button" accessibilityLabel={`Stored in ${whereLabel(file, classes)}. Change`} onPress={() => mover.move(file)}
            style={{ backgroundColor: colors.surface, borderRadius: 24, minHeight: 64, paddingVertical: 12, paddingLeft: 18, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Icon name="vault" size={20} />
            <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
              <Text style={{ fontSize: 15, fontFamily: font.semibold }} numberOfLines={1}>{whereLabel(file, classes)}</Text>
              <Text variant="sub">{file.sorted_by === 'student' ? 'You chose this' : 'Sorted by Semly'}</Text>
            </View>
            <View style={{ minHeight: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: colors.chip }}><Text style={{ fontSize: 14, fontFamily: font.semibold }}>Change</Text></View>
          </Pressable>
          {file.status === 'failed' ? (
            <Card style={{ gap: 12 }}>
              <Text variant="title">{file.error?.startsWith('unreadable') || file.error?.startsWith('upload') ? 'Semly couldn’t read this file' : 'The scan didn’t finish'}</Text>
              <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>{file.error?.startsWith('unreadable') || file.error?.startsWith('upload') ? 'A clearer photo or a PDF usually works.' : 'The AI was busy or unavailable. Your file is saved, so you can just try again.'}</Text>
              {file.storage_path || file.text ? <Button label={retrying ? 'Reading it…' : 'Try again'} disabled={retrying} onPress={retry} style={{ alignSelf: 'flex-start' }} /> : null}
            </Card>
          ) : null}
          {file.topics.length ? <Text variant="sub" style={{ paddingHorizontal: 4 }}>{file.topics.join(', ')}</Text> : null}

          {note ? (
            <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignSelf: 'flex-start', backgroundColor: colors.surface, borderRadius: 24, padding: 4 }}>
              {(['organized', 'original'] as const).map((k) => (
                <Pressable key={k} accessibilityRole="tab" accessibilityLabel={k === 'organized' ? 'Organized' : 'Original'} accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)}
                  style={{ minHeight: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: 'center', backgroundColor: tab === k ? colors.ink : 'transparent' }}>
                  <Text style={{ fontSize: 13, fontFamily: font.semibold, color: tab === k ? colors.inkText : colors.ink }}>{k === 'organized' ? 'Organized' : 'Original'}</Text>
                </Pressable>
              ))}
            </View>
          ) : file.status === 'ready' && file.doc_type !== 'syllabus' ? (
            <Card style={{ gap: 12 }}>
              <Text variant="title">Organize this note?</Text>
              <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>Semly turns it into a study guide using your note and this class’s files. Every part is checked against your pages and linked to where it came from. Your original stays as it is.</Text>
              <Button label={organizing ? 'Organizing…' : 'Organize it for me'} disabled={organizing} onPress={organize} style={{ alignSelf: 'flex-start' }} />
            </Card>
          ) : null}

          {note && tab === 'organized' ? (
            <View style={{ gap: 12 }}>
              {madeIn ? (
                <Card style={{ gap: 12 }}>
                  <Text style={{ fontSize: 14, lineHeight: 20 }}>This study guide was made before you moved the file. Redo it to use {file.class_id ? `${classLabel(classes.find((c) => c.id === file.class_id))}’s files` : 'only this file'}.</Text>
                  <Button label={organizing ? 'Organizing…' : 'Redo study guide'} disabled={organizing} onPress={organize} style={{ alignSelf: 'flex-start', minHeight: 44 }} />
                </Card>
              ) : null}
              <OrganizedNote note={note} sources={sources} onOpenPage={openPage} />
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <Button label="Copy outline" variant="secondary" onPress={async () => { await Clipboard.setStringAsync(toOutline(note)); setNotice('Outline copied'); }} style={{ minHeight: 44 }} />
                <Button label={organizing ? 'Organizing…' : 'Redo'} variant="secondary" disabled={organizing} onPress={organize} style={{ minHeight: 44 }} />
                <Button label="Remove organized version" variant="ghost" onPress={async () => { await deleteOrganized(file.id); setNote(null); }} style={{ minHeight: 44 }} />
              </View>
            </View>
          ) : null}

          {showOriginal && isImage && urls.length ? (
            <View style={{ gap: 10 }}>
              {urls.map((u, i) => (
                <Image key={u} source={{ uri: u }} accessibilityLabel={`Page ${i + 1}`} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 18, backgroundColor: colors.surface }} resizeMode="contain" />
              ))}
              {file.mime === 'application/pdf' && original ? <Button label="Open the PDF" variant="secondary" onPress={() => Linking.openURL(original)} /> : null}
            </View>
          ) : showOriginal && (original || urls.length) ? (
            <Button label="Open the original" variant="secondary" onPress={() => Linking.openURL(original ?? urls[0])} />
          ) : null}

          {showOriginal && file.text && !isImage ? (
            <Card>
              <Text variant="label">Text Semly read</Text>
              <Text style={{ fontSize: 14, lineHeight: 21 }}>{file.text.slice(0, 4000)}{file.text.length > 4000 ? '…' : ''}</Text>
            </Card>
          ) : null}

          {confirmDelete ? (
            <Card style={{ gap: 12 }}>
              <Text variant="title">Delete “{file.title}”?</Text>
              <Text variant="sub">The file and its pages are removed for good.</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button label="Cancel" variant="secondary" onPress={() => setConfirmDelete(false)} style={{ flex: 1 }} />
                <Button label="Delete for good" onPress={async () => { if ((await deleteFile(file)) === 'failed') return setNotice('The file wasn’t deleted. Try again.'); back(); }} style={{ flex: 1 }} />
              </View>
            </Card>
          ) : (
            <Button label="Delete file" variant="ghost" onPress={() => setConfirmDelete(true)} />
          )}
          {notice ? <Text variant="sub" accessibilityRole="alert" style={{ textAlign: 'center' }}>{notice}</Text> : null}
          {mover.sheet}
          <PageViewer urls={viewer?.urls ?? []} page={viewer?.page ?? null} onClose={() => setViewer(null)} onPage={(n) => setViewer((v) => (v ? { ...v, page: n } : v))} />
        </>
      )}
    </ScrollView>
  );
}
