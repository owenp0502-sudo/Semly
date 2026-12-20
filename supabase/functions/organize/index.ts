import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { encodeBase64 } from 'jsr:@std/encoding@1/base64';
import { cors, json } from '../_shared/cors.ts';
import { docxToText } from '../_shared/docx.ts';
import { organizeStudyNote, type Part, type StudySourceInput } from '../_shared/gemini.ts';
import { normalizeStudyNote, pickSources, type SourceFile } from '../_shared/organize.ts';
import { verifyStudyNote } from '../_shared/verify.ts';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

type FileRow = SourceFile & { user_id: string; title: string | null; mime: string | null; storage_path: string | null };
type Db = ReturnType<typeof createClient>;

/** Photos, or a PDF whose pages were rendered to JPEGs at upload. */
const hasPageImages = (f: FileRow) =>
  !!f.page_paths?.length && (!!f.mime?.startsWith('image/') || f.page_paths.every((p) => /\.jpe?g$/i.test(p)));

/** The pages Gemini sees for one source: page images when there are any, else the file itself, else typed text. */
async function readSource(db: Db, f: FileRow, pages: number): Promise<{ parts: Part[]; paged: boolean }> {
  if (!f.storage_path) return { parts: [{ text: f.text ?? '' }], paged: true };
  const paged = !!f.page_paths?.length;
  const paths = paged ? f.page_paths!.slice(0, pages) : [f.storage_path];
  const parts: Part[] = [];
  for (const path of paths) {
    const { data: blob, error } = await db.storage.from('vault').download(path);
    if (error || !blob) throw new Error('unreadable');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const mime = /\.jpe?g$/i.test(path) ? 'image/jpeg' : blob.type || f.mime || 'application/octet-stream';
    if (mime === DOCX || f.mime === DOCX) parts.push({ text: await docxToText(bytes) });
    else if (mime === 'text/plain') parts.push({ text: new TextDecoder().decode(bytes) });
    else parts.push({ mime, base64: encodeBase64(bytes) });
  }
  return { parts, paged: paged || parts.every((p) => 'text' in p) };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const userClient = createClient(URL_, ANON, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  const { data: u } = await userClient.auth.getUser();
  if (!u.user) return json({ error: 'unauthorized' }, 401);
  const userId = u.user.id;

  let fileId: string | undefined;
  try {
    fileId = (await req.json())?.fileId;
  } catch { /* handled below */ }
  if (!fileId) return json({ error: 'fileId required' }, 400);

  const db = createClient(URL_, SERVICE);
  const cols = 'id, user_id, class_id, doc_type, status, topics, page_paths, text, created_at, title, mime, storage_path';
  const { data: file } = await db.from('files').select(cols).eq('id', fileId).eq('user_id', userId).maybeSingle<FileRow>();
  if (!file) return json({ error: 'not found' }, 404);
  if (!Deno.env.get('GEMINI_API_KEY')) return json({ status: 'failed', reason: 'no_api_key' });
  // The evidence check needs Semly's own transcription of the note
  if (!file.text?.trim()) return json({ status: 'failed', reason: 'unreadable' });

  const { data: related } = file.class_id
    ? await db.from('files').select(cols).eq('user_id', userId).eq('class_id', file.class_id).eq('status', 'ready').neq('id', fileId).returns<FileRow[]>()
    : { data: [] as FileRow[] };
  const picked = pickSources(file, (related ?? []).filter((r) => r.text?.trim()));

  const inputs: StudySourceInput[] = [];
  try {
    for (const s of picked) inputs.push({ key: s.key, title: s.file.title ?? 'Untitled', ...(await readSource(db, s.file, s.pages)) });
  } catch {
    return json({ status: 'failed', reason: 'unreadable' });
  }

  let raw: unknown;
  try {
    raw = await organizeStudyNote(inputs);
  } catch (e) {
    return json({ status: 'failed', reason: String(e).includes('no_api_key') ? 'no_api_key' : 'ai_error' });
  }

  // Only pieces whose quote is found on the cited page of that source survive
  const texts = Object.fromEntries(picked.map((s) => [s.key, s.file.text ?? '']));
  const note = verifyStudyNote(normalizeStudyNote(raw, picked.map((s) => ({ key: s.key, pages: s.pages, images: hasPageImages(s.file) }))), texts);
  if (!note.sections.length) return json({ status: 'not_enough_evidence' });

  const sources = Object.fromEntries(picked.map((s) => [s.key, s.file.id]));
  const { error } = await db.from('note_versions').upsert(
    { user_id: userId, file_id: fileId, title: note.title, sections: note, sources, created_at: new Date().toISOString() },
    { onConflict: 'file_id' },
  );
  if (error) return json({ status: 'failed', reason: 'ai_error' });
  return json({ status: 'ready', title: note.title, sections: note.sections.length, dropped: note.dropped });
});
