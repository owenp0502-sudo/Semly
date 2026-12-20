import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { OrganizedNote } from '@/features/notes/OrganizedNote';
import { deleteOrganized, organizeFile, organizeMessage } from '@/features/notes/organizeActions';
import { PageViewer } from '@/features/notes/PageViewer';
import { deleteFile, moveFile, renameFile } from '@/features/vault/fileActions';
import { toOutline, type Organized } from '../../../supabase/functions/_shared/organize';
import { FOLDERS, type VaultClass, type VaultFile } from '@/features/vault/model';
import { supabase } from '@/lib/supabase';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/icons';
import { Text } from '@/ui/Text';

type Full = VaultFile & { text: string | null; error: string | null };

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked: on }} onPress={onPress}
      style={{ minHeight: 38, paddingHorizontal: 14, borderRadius: 19, justifyContent: 'center', backgroundColor: on ? colors.ink : colors.chip }}>
      <Text style={{ fontSize: 13, fontFamily: font.semibold, color: on ? colors.inkText : colors.ink }}>{label}</Text>
    </Pressable>
  );
}

export default function FilePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [file, setFile] = useState<Full | null>(null);
  const [classes, setClasses] = useState<VaultClass[]>([]);
  const [urls, setUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [note, setNote] = useState<Organized | null>(null);
  const [tab, setTab] = useState<'organized' | 'original'>('organized');
  const [organizing, setOrganizing] = useState(false);
  const [viewPage, setViewPage] = useState<number | null>(null);

  async function load() {
    const [f, c, nv] = await Promise.all([
      supabase.from('files').select('*').eq('id', id).maybeSingle(),
      supabase.from('classes').select('id, code, name').order('code'),
      supabase.from('note_versions').select('title, sections').eq('file_id', id).maybeSingle(),
    ]);
    setNote((nv.data as Organized | null) ?? null);
    const row = f.data as Full | null;
    setFile(row);
    setTitle(row?.title ?? '');
    setClasses((c.data as VaultClass[]) ?? []);
    setLoading(false);
    const paths = row?.page_paths?.length ? row.page_paths : row?.storage_path ? [row.storage_path] : [];
    if (paths.length) {
      const { data } = await supabase.storage.from('vault').createSignedUrls(paths, 3600);
      setUrls((data ?? []).map((d) => d.signedUrl).filter(Boolean) as string[]);
    }
  }

  useEffect(() => {
    if (id) load();
  }, [id]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/vault'));
  const isImage = file?.mime?.startsWith('image/');
  const sourceKind: 'images' | 'pdf' | 'text' = isImage ? 'images' : file?.mime === 'application/pdf' ? 'pdf' : 'text';
  const showOriginal = !note || tab === 'original';

  async function organize() {
    if (!file) return;
    setOrganizing(true);
    setNotice(null);
    const r = await organizeFile(file.id);
    setOrganizing(false);
    if (r.status === 'ready') {
      setTab('organized');
      load();
    } else setNotice(organizeMessage(r));
  }

  function openPage(p: number) {
    if (sourceKind === 'images') setViewPage(p);
    else if (sourceKind === 'pdf' && urls[0]) Linking.openURL(`${urls[0]}#page=${p}`);
    else setTab('original');
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={{ paddingTop: 16 + insets.top, paddingBottom: 40 + insets.bottom, paddingHorizontal: 16, gap: 18, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={back} style={{ flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, alignSelf: 'flex-start' }}>
        <Icon name="back" color={colors.ash} />
        <Text style={{ color: colors.ash, fontSize: 15, fontFamily: font.medium }}>Vault</Text>
      </Pressable>

      {loading ? <ActivityIndicator color={colors.ink} /> : !file ? (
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
          {file.status === 'failed' ? (
            <Card><Text variant="title">Semly couldn’t read this file</Text><Text variant="sub">It’s saved, but chat and the tutor can’t use it. A clearer photo or a PDF usually works.</Text></Card>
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
              <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>Semly rewrites it as a clean outline, with each part linked to the page it came from. Your original stays as it is.</Text>
              <Button label={organizing ? 'Organizing…' : 'Organize it for me'} disabled={organizing} onPress={organize} style={{ alignSelf: 'flex-start' }} />
            </Card>
          ) : null}

          {note && tab === 'organized' ? (
            <View style={{ gap: 12 }}>
              <OrganizedNote note={note} pageThumbs={isImage ? urls : []} sourceKind={sourceKind} onOpenPage={openPage} />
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
            </View>
          ) : showOriginal && urls.length ? (
            <Button label="Open the original" variant="secondary" onPress={() => Linking.openURL(urls[0])} />
          ) : null}

          {showOriginal && file.text && !isImage ? (
            <Card>
              <Text variant="label">Text Semly read</Text>
              <Text style={{ fontSize: 14, lineHeight: 21 }}>{file.text.slice(0, 4000)}{file.text.length > 4000 ? '…' : ''}</Text>
            </Card>
          ) : null}

          <Card style={{ gap: 12 }}>
            <Text variant="label">Class</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {classes.map((c) => (
                <Chip key={c.id} label={c.code ?? c.name} on={file.class_id === c.id}
                  onPress={async () => { await moveFile(file.id, c.id, file.folder === 'unsorted' ? 'notes' : file.folder); load(); }} />
              ))}
              <Chip label="Unsorted" on={!file.class_id} onPress={async () => { await moveFile(file.id, null, 'unsorted'); load(); }} />
            </View>
            {file.class_id ? (
              <>
                <Text variant="label">Folder</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {FOLDERS.map((fo) => (
                    <Chip key={fo.key} label={fo.label} on={file.folder === fo.key} onPress={async () => { await moveFile(file.id, file.class_id, fo.key); load(); }} />
                  ))}
                </View>
              </>
            ) : null}
          </Card>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Ask about this" variant="secondary" onPress={() => router.push({ pathname: '/ask', params: { file: file.id } })} style={{ flex: 1 }} />
            <Button label="Study this" onPress={() => router.push({ pathname: '/tutor', params: { file: file.id } })} style={{ flex: 1 }} />
          </View>

          {confirmDelete ? (
            <Card style={{ gap: 12 }}>
              <Text variant="title">Delete “{file.title}”?</Text>
              <Text variant="sub">The file and its pages are removed for good.</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button label="Cancel" variant="secondary" onPress={() => setConfirmDelete(false)} style={{ flex: 1 }} />
                <Button label="Delete for good" onPress={async () => { await deleteFile(file); back(); }} style={{ flex: 1 }} />
              </View>
            </Card>
          ) : (
            <Button label="Delete file" variant="ghost" onPress={() => setConfirmDelete(true)} />
          )}
          {notice ? <Text variant="sub" accessibilityRole="alert" style={{ textAlign: 'center' }}>{notice}</Text> : null}
          <PageViewer urls={urls} page={viewPage} onClose={() => setViewPage(null)} onPage={setViewPage} />
        </>
      )}
    </ScrollView>
  );
}
