import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { geminiJson, LITE } from '../_shared/aiCall.ts';
import { askLimit, buildEvidence, MAX_QUESTION, searchWords, studentDay, type Passage } from '../_shared/ask.ts';
import { cors, json } from '../_shared/cors.ts';
import { answerQuestion } from '../_shared/grounded.ts';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

/** One question, answered only from the student's own files, with where each part came from. */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  // Everything the answer is built from is read as the student, so the database itself keeps other people's files out
  const mine = createClient(URL_, ANON, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  const { data: u } = await mine.auth.getUser();
  if (!u.user) return json({ error: 'unauthorized' }, 401);
  const userId = u.user.id;

  let body: { question?: unknown; classId?: unknown; today?: unknown; earlier?: unknown } = {};
  try {
    body = (await req.json()) ?? {};
  } catch { /* handled below */ }
  const question = typeof body.question === 'string' ? body.question.trim().slice(0, MAX_QUESTION) : '';
  if (question.length < 2) return json({ error: 'question required' }, 400);
  const classId = typeof body.classId === 'string' ? body.classId : null;
  const earlier = Array.isArray(body.earlier) ? body.earlier.filter((q): q is string => typeof q === 'string').slice(-2) : [];

  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) return json({ status: 'failed', reason: 'no_api_key' });

  const { data: allClasses } = await mine.from('classes').select('id, code, name');
  const classes = (allClasses ?? []).filter((c) => !classId || c.id === classId);
  if (classId && !classes.length) return json({ error: 'class not found' }, 404);
  const ids = classes.map((c) => c.id);

  const [found, syllabus, items, categories, profile] = await Promise.all([
    mine.rpc('search_vault', { q: searchWords(question, earlier), in_class: classId, max_rows: 16 }),
    // For one class the whole syllabus fits, so nothing in it can be missed by word search
    classId
      ? mine.from('chunks').select('id, file_id, page, content, files!inner(title, doc_type, class_id, status)')
          .eq('files.class_id', classId).eq('files.doc_type', 'syllabus').eq('files.status', 'ready').order('page').limit(45)
      : Promise.resolve({ data: [], error: null }),
    ids.length ? mine.from('items').select('class_id, title, type, due_at, weight, needs_confirmation, source_file_id').in('class_id', ids).order('due_at', { nullsFirst: false }) : Promise.resolve({ data: [], error: null }),
    ids.length ? mine.from('grade_categories').select('class_id, name, weight').in('class_id', ids) : Promise.resolve({ data: [], error: null }),
    mine.from('profiles').select('plan').eq('id', userId).maybeSingle(),
  ]);
  if (found.error || syllabus.error || items.error || categories.error) return json({ status: 'failed', reason: 'ai_error' });

  // deno-lint-ignore no-explicit-any
  const pages: Passage[] = ((syllabus.data ?? []) as any[]).map((c) => ({ passage_id: c.id, file_id: c.file_id, title: c.files?.title ?? null, page: c.page, content: c.content }));
  const evidence = buildEvidence((found.data ?? []) as Passage[], pages, classes, items.data ?? [], categories.data ?? []);
  if (!evidence.length) {
    const { count } = await mine.from('files').select('id', { count: 'exact', head: true }).eq('status', 'ready');
    if (!count) return json({ status: 'no_files' });
    return json({ status: 'not_in_files', removed: 0 });
  }

  const db = createClient(URL_, SERVICE);
  const { data: left, error: countError } = await db.rpc('take_question', { uid: userId, lim: askLimit(profile.data?.plan ?? 'free') });
  if (countError) return json({ status: 'failed', reason: 'ai_error' });
  if (left === null) return json({ status: 'limit' });

  let answer;
  try {
    answer = await answerQuestion(question, evidence, (prompt) => geminiJson([{ text: prompt }], key, { preferred: LITE, tryMs: 20_000 }), { today: studentDay(body.today, new Date()), earlier });
  } catch (e) {
    await db.rpc('give_back_question', { uid: userId }); // our failure, not their question
    console.error('ask failed', String(e).slice(0, 300));
    return json({ status: 'failed', reason: String(e).includes(' 429 ') ? 'busy' : 'ai_error' });
  }

  const at = Date.now();
  await db.from('chat_messages').insert([
    { user_id: userId, class_id: classId, role: 'user', content: question, created_at: new Date(at).toISOString() },
    { user_id: userId, class_id: classId, role: 'assistant', content: answer.status === 'answered' ? answer.claims.map((c) => c.text).join(' ') : '', sources: answer, created_at: new Date(at + 1).toISOString() },
  ]);
  return json({ ...answer, left });
});
