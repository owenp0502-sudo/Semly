import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { encodeBase64 } from 'jsr:@std/encoding@1/base64';
import { cors, json } from '../_shared/cors.ts';
import { docxToText } from '../_shared/docx.ts';
import { organizeNote, type Part } from '../_shared/gemini.ts';
import { normalizeOrganized } from '../_shared/organize.ts';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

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
  const { data: file } = await db.from('files').select('*').eq('id', fileId).eq('user_id', userId).maybeSingle();
  if (!file) return json({ error: 'not found' }, 404);
  if (!Deno.env.get('GEMINI_API_KEY')) return json({ status: 'failed', reason: 'no_api_key' });

  // Same pages the scanner read; text-only notes are one page
  const parts: Part[] = [];
  try {
    if (!file.storage_path) {
      parts.push({ text: file.text ?? '' });
    } else {
      const paths: string[] = file.page_paths?.length ? file.page_paths : [file.storage_path];
      for (const path of paths) {
        const { data: blob, error } = await db.storage.from('vault').download(path);
        if (error || !blob) return json({ status: 'failed', reason: 'unreadable' });
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const mime = blob.type || file.mime;
        if (mime === DOCX || file.mime === DOCX) parts.push({ text: await docxToText(bytes) });
        else if (mime === 'text/plain') parts.push({ text: new TextDecoder().decode(bytes) });
        else parts.push({ mime, base64: encodeBase64(bytes) });
      }
    }
    if (parts.every((p) => 'text' in p && !p.text.trim())) return json({ status: 'failed', reason: 'unreadable' });
  } catch {
    return json({ status: 'failed', reason: 'unreadable' });
  }

  let organized;
  try {
    const pageCount = file.page_paths?.length || 1;
    // PDFs can hold many pages; trust the AI's page numbers up to a generous bound for them
    organized = normalizeOrganized(await organizeNote({ parts }), file.mime === 'application/pdf' ? 500 : pageCount);
  } catch (e) {
    return json({ status: 'failed', reason: String(e).includes('no_api_key') ? 'no_api_key' : 'ai_error' });
  }
  if (!organized.sections.length) return json({ status: 'failed', reason: 'unreadable' });

  const { error } = await db.from('note_versions').upsert(
    { user_id: userId, file_id: fileId, title: organized.title, sections: organized.sections, created_at: new Date().toISOString() },
    { onConflict: 'file_id' },
  );
  if (error) return json({ status: 'failed', reason: 'ai_error' });
  return json({ status: 'ready', title: organized.title, sections: organized.sections.length });
});
