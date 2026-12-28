import { supabase } from '@/lib/supabase';
import { AI_NAME } from './ai';
import type { Local } from './LocalAnswer';
import { todayIso } from '@/features/semester/weeks';
import type { Answer } from '../../../supabase/functions/_shared/grounded';

export type AskResult = (Answer & { left?: number }) | { status: 'no_files' } | { status: 'limit' } | { status: 'failed'; reason: 'no_api_key' | 'busy' | 'ai_error' };
export type Turn = { id: string; question: string; classId: string | null; result: AskResult | Local | null };
/** Answered on the device, with no files read and nothing counted. */
export const isLocal = (r: AskResult | Local): r is Local => ['about', 'plan', 'practice', 'news'].includes(r.status);

export async function askSem(question: string, classId: string | null, earlier: string[]): Promise<AskResult> {
  try {
    const { data, error } = await supabase.functions.invoke('ask', { body: { question, classId, today: todayIso(), earlier } });
    if (error || !data?.status) return { status: 'failed', reason: 'ai_error' };
    return data as AskResult;
  } catch {
    return { status: 'failed', reason: 'ai_error' };
  }
}

type Row = { id: string; class_id: string | null; role: 'user' | 'assistant'; content: string; sources: unknown };
const isAnswer = (v: unknown): v is Answer => !!v && typeof v === 'object' && ((v as Answer).status === 'answered' ? Array.isArray((v as { claims?: unknown }).claims) : (v as Answer).status === 'not_in_files');

/** Saved messages, oldest first, back into question-and-answer pairs. */
export function toTurns(rows: Row[]): Turn[] {
  const turns: Turn[] = [];
  for (const r of rows) {
    const last = turns[turns.length - 1];
    if (r.role === 'user') turns.push({ id: r.id, question: r.content, classId: r.class_id, result: null });
    else if (last && !last.result && isAnswer(r.sources)) last.result = r.sources;
  }
  return turns.filter((t) => t.result);
}

export async function loadTurns(): Promise<Turn[]> {
  const { data } = await supabase.from('chat_messages').select('id, class_id, role, content, sources').order('created_at', { ascending: false }).limit(60);
  return toTurns(((data as Row[]) ?? []).reverse());
}

export async function clearTurns(): Promise<boolean> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return false;
  const { error } = await supabase.from('chat_messages').delete().eq('user_id', data.user.id);
  return !error;
}

/** What to say when there's no answer to show. */
export function troubleText(r: Exclude<AskResult, { status: 'answered' }>): { title: string; body: string } {
  if (r.status === 'not_in_files') return { title: 'That’s not in your files.', body: `${AI_NAME} only answers from what you’ve added. If you have slides, notes or a handout that covers it, upload it and ask again.` };
  if (r.status === 'no_files') return { title: 'There’s nothing to read yet.', body: 'Upload a syllabus, slides or notes, then ask again.' };
  if (r.status === 'limit') return { title: 'You’ve used this month’s questions.', body: 'They come back on the first of next month.' };
  if (r.reason === 'no_api_key') return { title: `${AI_NAME} isn’t switched on yet.`, body: 'Nothing was counted against your questions.' };
  if (r.reason === 'busy') return { title: `${AI_NAME} is getting too many questions.`, body: 'Wait a minute and try again. This one wasn’t counted.' };
  return { title: 'That didn’t go through.', body: 'Try again in a minute. This one wasn’t counted.' };
}
