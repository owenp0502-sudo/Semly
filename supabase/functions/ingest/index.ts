import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { encodeBase64 } from 'jsr:@std/encoding@1/base64';
import { cors, json } from '../_shared/cors.ts';
import { docxToText } from '../_shared/docx.ts';
import { extractDocument, type ExtractInput, type Part } from '../_shared/gemini.ts';
import { matchClass, matchDateChanges, MAX_TEXT, normalizeMaterial, placeFile, type Stored } from '../_shared/material.ts';
import { mergeKept, normalizeExtraction } from '../_shared/syllabus.ts';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const auth = req.headers.get('Authorization') ?? '';
  const userClient = createClient(URL_, ANON, { global: { headers: { Authorization: auth } } });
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

  const fail = async (reason: 'no_api_key' | 'unreadable' | 'ai_error', detail?: string) => {
    await db.from('files').update({ status: 'failed', error: detail ? `${reason}: ${detail}`.slice(0, 500) : reason }).eq('id', fileId);
    return json({ status: 'failed', reason });
  };

  if (!Deno.env.get('GEMINI_API_KEY')) return fail('no_api_key');

  // 1. Read the document (several photos arrive as pages of one file)
  let input: ExtractInput;
  try {
    if (!file.storage_path) {
      input = { parts: [{ text: file.text ?? '' }] };
    } else {
      const paths: string[] = file.page_paths?.length ? file.page_paths : [file.storage_path];
      const parts: Part[] = [];
      for (const path of paths) {
        const { data: blob, error } = await db.storage.from('vault').download(path);
        if (error || !blob) return fail('unreadable', error?.message);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const mime = /\.jpe?g$/i.test(path) ? 'image/jpeg' : blob.type || file.mime;
        if (mime === DOCX || file.mime === DOCX) parts.push({ text: await docxToText(bytes) });
        else if (mime === 'text/plain') parts.push({ text: new TextDecoder().decode(bytes) });
        else parts.push({ mime, base64: encodeBase64(bytes) });
      }
      input = { parts };
    }
    if (input.parts.every((p) => 'text' in p && !p.text.trim())) return fail('unreadable', 'empty text');
  } catch (e) {
    return fail('unreadable', String(e));
  }

  // 2. Ask the AI what this is, then normalize
  const { data: myClasses } = await db.from('classes').select('id, code, name').eq('user_id', userId);
  let raw: Record<string, unknown>;
  try {
    raw = (await extractDocument(input, myClasses ?? [])) as Record<string, unknown>;
  } catch (e) {
    return fail(String(e).includes('no_api_key') ? 'no_api_key' : 'ai_error', String(e));
  }
  // Typed text and Word files are their own ground truth: keep the student's words, not a re-transcription
  const ownText = input.parts.every((p) => 'text' in p) ? input.parts.map((p) => ('text' in p ? p.text : '')).join('\n\n').slice(0, MAX_TEXT) : null;
  const text = ownText ?? (typeof raw?.text === 'string' ? raw.text.slice(0, MAX_TEXT) : null);
  const syl = raw?.kind === 'syllabus' && raw.syllabus && typeof raw.syllabus === 'object' ? (raw.syllabus as Record<string, unknown>) : null;
  const extraction = normalizeExtraction(syl && syl.course ? { isSyllabus: true, ...syl } : null);

  // Read again now: the student may have moved the file while it was being scanned
  const { data: place } = await db.from('files').select('class_id, folder, sorted_by').eq('id', fileId).maybeSingle<Stored>();
  const now: Stored = place ?? file;
  const chosen = now.sorted_by === 'student';

  if (!extraction.isSyllabus) {
    // Class material: file it, and turn announced date moves into suggestions
    const m = normalizeMaterial(raw?.material);
    const match = placeFile(now, m.docType, matchClass(m.classHint, myClasses ?? []));
    const folder = match.folder;
    await db.from('files').update({
      status: 'ready', error: null, title: m.title, doc_type: match.docType, folder,
      class_id: match.classId, suggested_class_id: match.suggestedClassId, file_date: m.date,
      topics: m.topics, text: text ?? m.text,
    }).eq('id', fileId);
    let suggestions = 0;
    if (match.classId && m.dateChanges.length) {
      const { data: items } = await db.from('items').select('id, title, due_at').eq('class_id', match.classId);
      const changes = matchDateChanges(m.dateChanges, items ?? []);
      if (changes.length) {
        await db.from('suggestions').insert(changes.map((c) => ({
          user_id: userId, item_id: c.itemId, field: 'due_at', old_value: c.oldValue, new_value: c.newValue, source_file_id: fileId,
        })));
        suggestions = changes.length;
      }
    }
    return json({ status: 'filed', classId: match.classId, suggestedClassId: match.suggestedClassId, folder, title: m.title, suggestions });
  }

  // 3. Term
  const termName = extraction.term.name ?? 'This term';
  let { data: term } = await db.from('terms').select('*').eq('user_id', userId).eq('name', termName).maybeSingle();
  if (!term) {
    ({ data: term } = await db.from('terms').insert({ user_id: userId, name: termName, starts_on: extraction.term.startsOn, ends_on: extraction.term.endsOn }).select().single());
  } else if (extraction.term.startsOn || extraction.term.endsOn) {
    await db.from('terms').update({ starts_on: term.starts_on ?? extraction.term.startsOn, ends_on: term.ends_on ?? extraction.term.endsOn }).eq('id', term.id);
  }

  // 4. Class: same code (case-insensitive) or same name updates the existing class
  const c = extraction.course;
  let existing = null;
  // A class the student picked for this syllabus is the class, and keeps its name
  if (chosen && now.class_id) ({ data: existing } = await db.from('classes').select('*').eq('user_id', userId).eq('id', now.class_id).maybeSingle());
  const picked = !!existing;
  if (!existing && c.code) ({ data: existing } = await db.from('classes').select('*').eq('user_id', userId).ilike('code', c.code).maybeSingle());
  if (!existing) ({ data: existing } = await db.from('classes').select('*').eq('user_id', userId).eq('name', c.name).maybeSingle());
  const classRow = { user_id: userId, term_id: term?.id ?? null, code: picked ? existing.code ?? c.code : c.code, name: picked ? existing.name : c.name, meeting_info: c.meeting, professor: c.professor };
  const { data: cls, error: clsErr } = existing
    ? await db.from('classes').update(classRow).eq('id', existing.id).select().single()
    : await db.from('classes').insert(classRow).select().single();
  if (clsErr || !cls) return fail('ai_error', clsErr?.message);

  // 5. Replace what earlier syllabus scans wrote for this class
  const { data: oldSyllabi } = await db.from('files').select('id').eq('class_id', cls.id).eq('doc_type', 'syllabus');
  const oldIds = [...(oldSyllabi ?? []).map((f: { id: string }) => f.id), fileId];
  const { data: doneRows } = await db.from('items').select('title').eq('class_id', cls.id).eq('status', 'done').in('source_file_id', oldIds);
  const done = new Set((doneRows ?? []).map((d: { title: string }) => d.title.trim().toLowerCase()));
  await db.from('items').delete().eq('class_id', cls.id).in('source_file_id', oldIds);
  await db.from('policies').delete().eq('class_id', cls.id).in('source_file_id', oldIds);
  await db.from('grade_categories').delete().eq('class_id', cls.id);

  if (extraction.categories.length)
    await db.from('grade_categories').insert(extraction.categories.map((g) => ({ user_id: userId, class_id: cls.id, name: g.name, weight: Math.min(100, g.weight) })));
  // Deadlines the student added or edited have no source file, so they are still here. They win; a different date becomes a suggestion.
  const { data: kept } = await db.from('items').select('id, title, due_at').eq('class_id', cls.id);
  const { fresh, differ } = mergeKept(extraction.items, kept ?? []);
  if (differ.length) {
    await db.from('suggestions').delete().in('item_id', differ.map((x) => x.itemId)).eq('status', 'pending');
    await db.from('suggestions').insert(differ.map((x) => ({ user_id: userId, item_id: x.itemId, field: 'due_at', old_value: x.old, new_value: x.to, source_file_id: fileId })));
  }
  if (fresh.length)
    await db.from('items').insert(
      fresh.map((i) => ({
        user_id: userId, class_id: cls.id, title: i.title, type: i.type, week: i.week, weight: i.weight,
        due_at: i.dueOn ? `${i.dueOn}T12:00:00Z` : null, needs_confirmation: i.needsConfirmation, source_file_id: fileId,
        status: done.has(i.title.trim().toLowerCase()) ? 'done' : 'open', // a re-scan keeps what was checked off
      })),
    );
  if (extraction.policies.length)
    await db.from('policies').insert(extraction.policies.map((p) => ({ user_id: userId, class_id: cls.id, kind: p.kind, text: p.text, source_file_id: fileId })));

  await db.from('files').update({
    status: 'ready', class_id: cls.id, folder: picked && now.folder !== 'unsorted' ? now.folder : 'syllabus', doc_type: 'syllabus', error: null,
    title: `${cls.code ?? cls.name} syllabus`, text, suggested_class_id: null,
  }).eq('id', fileId);

  return json({
    status: 'ready',
    classId: cls.id,
    itemCount: extraction.items.length,
    needsConfirmation: extraction.items.filter((i) => i.needsConfirmation).length,
    found: {
      categories: extraction.categories.length,
      policies: extraction.policies.length,
      professor: !!c.professor.name,
    },
  });
});
