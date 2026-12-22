import { supabase } from '@/lib/supabase';

const TABLES = ['terms', 'classes', 'items', 'grade_categories', 'policies', 'files', 'note_versions'] as const;

/** Everything Semly holds about the signed-in student, as JSON. The private calendar link is left out. */
export async function collectMyData(userId: string): Promise<string | null> {
  const [me, ...rest] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    ...TABLES.map((t) => supabase.from(t).select('*')),
  ]);
  if (me.error || rest.some((r) => r.error)) return null;
  const { calendar_token: _link, stripe_customer_id: _stripe, ...profile } = (me.data ?? {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), profile };
  TABLES.forEach((t, i) => (out[t] = rest[i].data ?? []));
  return JSON.stringify(out, null, 2);
}

/** Saves text as a file in the browser. */
export function downloadText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Deletes the account, every file and every row. Only the server can do it, and only for the caller. */
export async function deleteAccount(): Promise<boolean> {
  try {
    const { data, error } = await supabase.functions.invoke('delete-account', { body: { confirm: 'DELETE' } });
    return !error && data?.status === 'deleted';
  } catch {
    return false;
  }
}
