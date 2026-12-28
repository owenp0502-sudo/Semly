import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { adjustPrompt, checkChanges, MAX_NEWS } from '../_shared/adjust.ts';
import { geminiJson, LITE } from '../_shared/aiCall.ts';
import { askLimit, studentDay } from '../_shared/ask.ts';
import { cors, json } from '../_shared/cors.ts';

const URL_ = Deno.env.get('SUPABASE_URL')!;

/** Reads what a professor changed and proposes edits to the student's deadlines. It never writes them. */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const mine = createClient(URL_, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  const { data: u } = await mine.auth.getUser();
  if (!u.user) return json({ error: 'unauthorized' }, 401);

  let body: { news?: unknown; classId?: unknown; today?: unknown } = {};
  try {
    body = (await req.json()) ?? {};
  } catch { /* handled below */ }
  const news = typeof body.news === 'string' ? body.news.trim().slice(0, MAX_NEWS) : '';
  if (news.length < 4) return json({ error: 'text required' }, 400);
  const classId = typeof body.classId === 'string' ? body.classId : null;
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) return json({ status: 'failed', reason: 'no_api_key' });

  const [c, i, p] = await Promise.all([
    mine.from('classes').select('id, code, name').order('code'),
    mine.from('items').select('id, class_id, title, type, due_at, weight').eq('status', 'open').order('due_at', { nullsFirst: false }).limit(200),
    mine.from('profiles').select('plan').eq('id', u.user.id).maybeSingle(),
  ]);
  if (c.error || i.error) return json({ status: 'failed', reason: 'ai_error' });
  const classes = (c.data ?? []).filter((x) => !classId || x.id === classId);
  if (!classes.length) return json({ status: 'no_classes' });
  const ids = new Set(classes.map((x) => x.id));
  const items = (i.data ?? []).filter((x) => ids.has(x.class_id));

  const db = createClient(URL_, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: left, error: countError } = await db.rpc('take_question', { uid: u.user.id, lim: askLimit(p.data?.plan ?? 'free') });
  if (countError) return json({ status: 'failed', reason: 'ai_error' });
  if (left === null) return json({ status: 'limit' });

  const today = studentDay(body.today, new Date());
  try {
    const raw = await geminiJson([{ text: adjustPrompt(news, items, classes, today, classId) }], key, { preferred: LITE, tryMs: 20_000 });
    return json({ status: 'ok', changes: checkChanges(raw, news, items, classes, today) });
  } catch (e) {
    await db.rpc('give_back_question', { uid: u.user.id });
    console.error('adjust failed', String(e).slice(0, 300));
    return json({ status: 'failed', reason: String(e).includes(' 429 ') ? 'busy' : 'ai_error' });
  }
});
