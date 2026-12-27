import { supabase } from '@/lib/supabase';
import type { Change } from '../../../supabase/functions/_shared/adjust';
import { todayIso } from './weeks';
import type { ItemRow } from './useSemester';

export type ItemDraft = { class_id: string; title: string; type: string; due: string | null; weight: number | null };

const row = (d: ItemDraft) => ({ class_id: d.class_id, title: d.title.trim(), type: d.type, due_at: d.due ? `${d.due}T12:00:00Z` : null, weight: d.weight, needs_confirmation: !d.due });

/** An edited deadline is the student's: letting go of its syllabus file means a re-scan leaves it alone. */
export const saveItem = async (id: string, d: ItemDraft) => !(await supabase.from('items').update({ ...row(d), source_file_id: null }).eq('id', id)).error;
export const removeItem = async (id: string) => !(await supabase.from('items').delete().eq('id', id)).error;

export async function addItem(userId: string, d: ItemDraft): Promise<string | null> {
  const { data, error } = await supabase.from('items').insert({ user_id: userId, ...row(d) }).select('id').single();
  return error ? null : (data as { id: string }).id;
}

/** Puts a deadline back exactly as it was, whether it was changed or deleted. */
export async function restoreItem(userId: string, i: ItemRow): Promise<boolean> {
  const { id, class_id, title, type, due_at, week, weight, needs_confirmation, status } = i;
  return !(await supabase.from('items').upsert({ id, user_id: userId, class_id, title, type, due_at, week, weight, needs_confirmation, status })).error;
}

export type AdjustResult = { status: 'ok'; changes: Change[] } | { status: 'limit' } | { status: 'no_classes' } | { status: 'failed'; reason: 'no_api_key' | 'busy' | 'ai_error' };

export async function readNews(news: string, classId: string | null): Promise<AdjustResult> {
  try {
    const { data, error } = await supabase.functions.invoke('adjust', { body: { news, classId, today: todayIso() } });
    return error || !data?.status ? { status: 'failed', reason: 'ai_error' } : (data as AdjustResult);
  } catch {
    return { status: 'failed', reason: 'ai_error' };
  }
}

/** Makes the ticked changes. Returns how to undo them, and how many didn't save. */
export async function applyChanges(userId: string, changes: Change[], items: ItemRow[]): Promise<{ failed: number; undo: () => Promise<boolean> }> {
  const before: ItemRow[] = [];
  const added: string[] = [];
  let failed = 0;
  for (const c of changes) {
    const old = items.find((i) => i.id === c.itemId);
    if (c.kind === 'add') {
      const id = await addItem(userId, { class_id: c.classId, title: c.title, type: c.type, due: c.to, weight: c.weight });
      if (id) added.push(id);
      else failed++;
      continue;
    }
    if (!old) { failed++; continue; }
    const ok = c.kind === 'cancel' ? await removeItem(old.id)
      : await saveItem(old.id, { class_id: old.class_id, title: old.title, type: old.type ?? 'other', due: c.kind === 'move' ? c.to : old.due_at?.slice(0, 10) ?? null, weight: c.kind === 'weight' ? c.weight : old.weight });
    if (ok) before.push(old);
    else failed++;
  }
  return {
    failed,
    undo: async () => {
      const done = await Promise.all([...before.map((i) => restoreItem(userId, i)), ...added.map(removeItem)]);
      return done.every(Boolean);
    },
  };
}
