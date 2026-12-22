import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { cors, json } from '../_shared/cors.ts';
import { allPaths, PAGE } from '../_shared/purge.ts';

const URL_ = Deno.env.get('SUPABASE_URL')!;

// Deletes the signed-in student's own account: stored files first, then the account (its rows cascade).
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const userClient = createClient(URL_, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  const { data: u } = await userClient.auth.getUser();
  if (!u.user) return json({ error: 'unauthorized' }, 401);
  const body = await req.json().catch(() => null);
  if (body?.confirm !== 'DELETE') return json({ error: 'confirm required' }, 400);

  const db = createClient(URL_, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const bucket = db.storage.from('vault');
  try {
    const paths = await allPaths(u.user.id, async (prefix, offset) => {
      const { data, error } = await bucket.list(prefix, { limit: PAGE, offset });
      if (error) throw new Error(error.message);
      return (data ?? []) as { name: string; id: string | null }[];
    });
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await bucket.remove(paths.slice(i, i + 100));
      if (error) throw new Error(error.message);
    }
    const { error } = await db.auth.admin.deleteUser(u.user.id);
    if (error) throw new Error(error.message);
  } catch (e) {
    console.error('delete-account', String(e));
    return json({ status: 'failed' }, 500);
  }
  return json({ status: 'deleted' });
});
