import { supabase } from '@/lib/supabase';
import type { Practice } from '../../../supabase/functions/_shared/grounded';

export type { Practice };
export type PracticeResult =
  | { status: 'ok'; sessionId: string | null; questions: Practice[] }
  | { status: 'no_material' | 'topic_not_found' | 'none_held_up' | 'limit' }
  | { status: 'failed'; reason: 'no_api_key' | 'busy' | 'ai_error' };

/** The AI tends to list the right answer first, which would give it away. */
export function shuffled<T>(list: T[], rand: () => number = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export async function getPractice(classId: string, topic: string | null): Promise<PracticeResult> {
  try {
    const { data, error } = await supabase.functions.invoke('practice', { body: { classId, topic } });
    if (error || !data?.status) return { status: 'failed', reason: 'ai_error' };
    const r = data as PracticeResult;
    return r.status === 'ok' ? { ...r, questions: r.questions.map((q) => ({ ...q, options: shuffled(q.options) })) } : r;
  } catch {
    return { status: 'failed', reason: 'ai_error' };
  }
}

/** Remembered so Study can say what to go back over. Losing one never gets in the way. */
export async function saveAnswer(userId: string, sessionId: string, q: Practice, answer: string, correct: boolean) {
  await supabase.from('tutor_answers').insert({ user_id: userId, session_id: sessionId, question: { type: q.type, prompt: q.prompt, answer: q.answer }, answer, correct, topic: q.topic });
}

export type AnswerRow = { topic: string | null; correct: boolean | null; tutor_sessions: { class_id: string } | null };
export type Weak = { classId: string; topic: string; missed: number };

/** Topics whose latest answer was wrong, most missed first. Rows come newest first. */
export function weakTopics(rows: AnswerRow[], max = 3): Weak[] {
  const seen = new Map<string, Weak & { lastRight: boolean }>();
  for (const r of rows) {
    if (!r.topic || !r.tutor_sessions) continue;
    const key = `${r.tutor_sessions.class_id}:${r.topic.trim().toLowerCase()}`;
    const old = seen.get(key);
    if (!old) seen.set(key, { classId: r.tutor_sessions.class_id, topic: r.topic, missed: r.correct ? 0 : 1, lastRight: !!r.correct });
    else if (!r.correct) old.missed++;
  }
  return [...seen.values()].filter((w) => !w.lastRight).sort((a, b) => b.missed - a.missed).slice(0, max).map(({ classId, topic, missed }) => ({ classId, topic, missed }));
}

export async function loadWeak(): Promise<Weak[]> {
  const { data } = await supabase.from('tutor_answers').select('topic, correct, tutor_sessions(class_id)').order('created_at', { ascending: false }).limit(200);
  return weakTopics((data as unknown as AnswerRow[]) ?? []);
}
