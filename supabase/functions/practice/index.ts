import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { geminiJson, LITE } from '../_shared/aiCall.ts';
import { askLimit, type Passage } from '../_shared/ask.ts';
import { cors, json } from '../_shared/cors.ts';
import { writePractice } from '../_shared/grounded.ts';
import { MAX_TOPIC, practiceEvidence, spread } from '../_shared/practice.ts';

const URL_ = Deno.env.get('SUPABASE_URL')!;

/** Practice questions for one class, each proven against the student's own slides and notes. */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const mine = createClient(URL_, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  const { data: u } = await mine.auth.getUser();
  if (!u.user) return json({ error: 'unauthorized' }, 401);

  let body: { classId?: unknown; topic?: unknown } = {};
  try {
    body = (await req.json()) ?? {};
  } catch { /* handled below */ }
  if (typeof body.classId !== 'string') return json({ error: 'classId required' }, 400);
  const classId = body.classId;
  const topic = typeof body.topic === 'string' && body.topic.trim() ? body.topic.trim().slice(0, MAX_TOPIC) : null;
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) return json({ status: 'failed', reason: 'no_api_key' });

  // Read as the student, so the database keeps other people's files out
  const [files, profile] = await Promise.all([
    mine.from('files').select('id, title, doc_type').eq('class_id', classId).eq('status', 'ready'),
    mine.from('profiles').select('plan').eq('id', u.user.id).maybeSingle(),
  ]);
  if (files.error) return json({ status: 'failed', reason: 'ai_error' });
  const study = new Map((files.data ?? []).filter((f) => !['syllabus', 'announcement'].includes(f.doc_type ?? '')).map((f) => [f.id, f.title]));
  if (!study.size) return json({ status: 'no_material' });

  let passages: Passage[];
  if (topic) {
    const { data, error } = await mine.rpc('search_vault', { q: topic, in_class: classId, max_rows: 24 });
    if (error) return json({ status: 'failed', reason: 'ai_error' });
    passages = ((data ?? []) as Passage[]).filter((p) => study.has(p.file_id));
    if (!passages.length) return json({ status: 'topic_not_found' });
  } else {
    const { data, error } = await mine.from('chunks').select('id, file_id, page, content').in('file_id', [...study.keys()]).order('page').limit(400);
    if (error) return json({ status: 'failed', reason: 'ai_error' });
    passages = (data ?? []).map((c) => ({ passage_id: c.id, file_id: c.file_id, title: study.get(c.file_id) ?? null, page: c.page, content: c.content }));
  }
  const evidence = practiceEvidence(spread(passages, 14), classId);
  if (!evidence.length) return json({ status: 'no_material' });

  const db = createClient(URL_, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: left, error: countError } = await db.rpc('take_question', { uid: u.user.id, lim: askLimit(profile.data?.plan ?? 'free') });
  if (countError) return json({ status: 'failed', reason: 'ai_error' });
  if (left === null) return json({ status: 'limit' });

  try {
    // Some won't survive the checks, so ask for a few more than needed
    const questions = (await writePractice(topic, 9, evidence, (prompt) => geminiJson([{ text: prompt }], key, { preferred: LITE, tryMs: 30_000 }))).slice(0, 6);
    if (!questions.length) {
      await db.rpc('give_back_question', { uid: u.user.id });
      return json({ status: 'none_held_up' });
    }
    const { data: session } = await mine.from('tutor_sessions').insert({ user_id: u.user.id, class_id: classId, scope: { topic } }).select('id').single();
    return json({ status: 'ok', sessionId: session?.id ?? null, questions });
  } catch (e) {
    await db.rpc('give_back_question', { uid: u.user.id });
    console.error('practice failed', String(e).slice(0, 300));
    return json({ status: 'failed', reason: String(e).includes(' 429 ') ? 'busy' : 'ai_error' });
  }
});
