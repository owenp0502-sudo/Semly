// What Ask looks at, and how much of it a student gets. Pure, shared by the ask function and Jest.
import { deadlineEvidence, keyed, type Evidence } from './grounded.ts';

/** While nothing is for sale everyone gets the testing limit. Flip this when checkout opens. */
export const TESTING = true;
const TESTING_LIMIT = 200;
/** "Unlimited" still needs a ceiling against abuse; no student should ever meet it. */
const LIMITS: Record<string, number> = { free: 10, plus: 2000, pro: 2000 };
export const askLimit = (plan: string | null): number => (TESTING ? TESTING_LIMIT : LIMITS[plan ?? 'free'] ?? LIMITS.free);

export const MAX_QUESTION = 500;

// Students and syllabi use different words for the same thing. Search matches words, so it gets both.
const SAME: [RegExp, string][] = [
  [/\b(late|extension|overdue|turn(ed|ing)? in)\b/i, 'late penalty deadline submit accepted extension'],
  [/\b(absent|absence|absences|miss|missed|skip|attend|attendance)\b/i, 'attendance absence absences missed excused'],
  [/\b(grade|graded|grading|worth|weight|percent|points)\b/i, 'grade grading percent points weight'],
  [/\b(prof|professor|teacher|instructor|email|office)\b/i, 'instructor professor email office hours'],
  [/\b(final|midterm|test|exam|quiz)\b/i, 'exam final midterm test quiz'],
  [/\b(ai|chatgpt|gemini|claude|cheat|cheating|plagiarism)\b/i, 'AI artificial intelligence academic integrity plagiarism'],
  [/\b(book|textbook|reading|readings|buy|materials)\b/i, 'textbook required materials reading'],
  [/\b(drop|dropped|lowest)\b/i, 'drop dropped lowest'],
];
export function searchWords(question: string, earlier: string[] = []): string {
  const short = question.trim().split(/\s+/).length < 5; // "what about the final?" leans on the question before it
  const q = short && earlier.length ? `${question} ${earlier[earlier.length - 1]}` : question;
  return [q, ...SAME.filter(([re]) => re.test(q)).map(([, words]) => words)].join(' ').slice(0, 480);
}

export type Passage = { passage_id: string; file_id: string; title: string | null; page: number | null; content: string };
type ClassRow = { id: string; code: string | null; name: string };
type ItemRow = { class_id: string; title: string; type: string | null; due_at: string | null; weight: number | null; needs_confirmation: boolean; source_file_id: string | null };
type CategoryRow = { class_id: string; name: string; weight: number };

const MAX_PASSAGES = 60;
const MAX_ITEMS = 120;

/** Everything one question may be answered from: best passages first, then the syllabus, then deadlines and weights. */
export function buildEvidence(found: Passage[], syllabus: Passage[], classes: ClassRow[], items: ItemRow[], categories: CategoryRow[]): Evidence[] {
  const seen = new Set<string>();
  const pages = [...found, ...syllabus].filter((p) => p.content.trim() && !seen.has(p.passage_id) && seen.add(p.passage_id)).slice(0, MAX_PASSAGES);
  const facts = classes.flatMap((c) => {
    const name = c.code ?? c.name;
    return [
      ...deadlineEvidence(items.filter((i) => i.class_id === c.id).map((i) => ({ ...i, type: i.type ?? 'assignment' })), name),
      ...categories.filter((g) => g.class_id === c.id).map((g) => ({ kind: 'grade' as const, fileId: null, title: `${name} syllabus`, page: null, text: `${g.name} counts for ${Number(g.weight)}% of the final grade in ${name}.` })),
    ].map((e) => ({ ...e, classId: c.id }));
  });
  return keyed([...pages.map((p) => ({ kind: 'page' as const, fileId: p.file_id, title: p.title ?? 'Untitled', page: p.page, text: p.content })), ...facts.slice(0, MAX_ITEMS)]);
}

/** The student's own date, or the server's when it's missing or nonsense. */
export function studentDay(sent: unknown, server: Date): string {
  const fallback = server.toISOString().slice(0, 10);
  if (typeof sent !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(sent)) return fallback;
  const t = Date.parse(`${sent}T12:00:00Z`);
  return Number.isFinite(t) && Math.abs(t - server.getTime()) < 2 * 86_400_000 ? sent : fallback;
}
