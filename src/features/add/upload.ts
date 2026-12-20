import { supabase } from '@/lib/supabase';

export const MAX_BYTES = 20 * 1024 * 1024;
export const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const ACCEPTED = ['image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp', 'application/pdf', DOCX, 'text/plain'];

export type PickedFile = { uri: string; name: string; mime: string; size: number };
export type AddInput = { kind: 'files'; files: PickedFile[] } | { kind: 'text'; text: string };

export type IngestResult =
  | { status: 'ready'; classId: string; itemCount: number; needsConfirmation: number; found?: { categories: number; policies: number; professor: boolean } }
  | { status: 'filed'; classId: string | null; suggestedClassId: string | null; folder: string; title: string; suggestions: number }
  | { status: 'failed'; reason: 'no_api_key' | 'unreadable' | 'ai_error' };

export type AddOutcome = IngestResult | 'too_big' | 'unsupported';

const safe = (name: string) => name.replace(/[^\w.\-]+/g, '_').slice(-80) || 'file';

export async function runIngest(fileId: string): Promise<IngestResult> {
  try {
    const { data, error } = await supabase.functions.invoke('ingest', { body: { fileId } });
    if (error || !data?.status) return { status: 'failed', reason: 'ai_error' };
    return data as IngestResult;
  } catch {
    return { status: 'failed', reason: 'ai_error' };
  }
}

/**
 * Saves what the student added and scans it. Several photos are treated as pages of one document.
 * Returns the new file id (when one was created) so the caller can retry the scan.
 */
export async function addUpload(input: AddInput): Promise<{ fileId?: string; result: AddOutcome }> {
  if (input.kind === 'files') {
    if (input.files.some((f) => !ACCEPTED.includes(f.mime))) return { result: 'unsupported' };
    if (input.files.some((f) => f.size > MAX_BYTES)) return { result: 'too_big' };
  }

  const { data: s } = await supabase.auth.getSession();
  const userId = s.session?.user.id;
  if (!userId) return { result: { status: 'failed', reason: 'unreadable' } };

  if (input.kind === 'text') {
    const { data, error } = await supabase
      .from('files')
      .insert({ user_id: userId, title: 'Pasted text', mime: 'text/plain', text: input.text })
      .select()
      .single();
    if (error || !data) return { result: { status: 'failed', reason: 'unreadable' } };
    return { fileId: data.id, result: await runIngest(data.id) };
  }

  const first = input.files[0];
  const title = input.files.length > 1 ? `${input.files.length} photos` : first.name;
  const { data: row, error: insErr } = await supabase
    .from('files')
    .insert({ user_id: userId, title, mime: first.mime })
    .select()
    .single();
  if (insErr || !row) return { result: { status: 'failed', reason: 'unreadable' } };
  const fileId: string = row.id;

  const paths: string[] = [];
  for (const [i, f] of input.files.entries()) {
    const path = `${userId}/${fileId}/${i + 1}-${safe(f.name)}`;
    try {
      const blob = await (await fetch(f.uri)).blob();
      const { error } = await supabase.storage.from('vault').upload(path, blob, { contentType: f.mime, upsert: true });
      if (error) throw new Error(error.message);
      paths.push(path);
    } catch (e) {
      await supabase.from('files').update({ status: 'failed', error: `upload: ${String(e)}`.slice(0, 500) }).eq('id', fileId);
      return { fileId, result: { status: 'failed', reason: 'unreadable' } };
    }
  }
  await supabase.from('files').update({ storage_path: paths[0], page_paths: paths }).eq('id', fileId);
  return { fileId, result: await runIngest(fileId) };
}
