import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { buildIcs } from '../_shared/ics.ts';

// Public calendar feed. The secret token in the URL is the only key, so unknown tokens get a bare 404.
Deno.serve(async (req) => {
  const token = new URL(req.url).searchParams.get('token')?.trim() ?? '';
  if (!/^[a-f0-9]{36}$/.test(token)) return new Response('Not found', { status: 404 });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: profile } = await db.from('profiles').select('id, name').eq('calendar_token', token).maybeSingle();
  if (!profile) return new Response('Not found', { status: 404 });

  const { data: rows } = await db
    .from('items')
    .select('id, title, weight, due_at, classes(code, name)')
    .eq('user_id', profile.id)
    .not('due_at', 'is', null)
    .order('due_at');

  const items = (rows ?? []).map((r: { id: string; title: string; weight: number | null; due_at: string; classes: { code: string | null; name: string } | null }) => ({
    id: r.id,
    title: r.title,
    classCode: r.classes?.code ?? r.classes?.name ?? null,
    dueOn: r.due_at.slice(0, 10),
    weight: r.weight,
  }));
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return new Response(buildIcs(items, 'Semly', stamp), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-cache' },
  });
});
