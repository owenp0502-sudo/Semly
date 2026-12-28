import type { VaultFile } from '@/features/vault/model';
import { countWord, fmtDay } from '@/features/semester/format';
import { relativeDue } from '@/features/semester/relative';
import { dueOn, type ClassRow, type ItemRow } from '@/features/semester/useSemester';
import { readyToOrganize } from '@/features/study/pick';
import type { IconName } from '@/ui/icons';

// Everything Home says is worked out here from real deadlines and files. No AI, so nothing can be made up.

const LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const at = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86_400_000;
export const daysUntil = (due: string, today: string) => Math.round(at(due) - at(today));
export const addDays = (iso: string, n: number) => new Date((at(iso) + n) * 86_400_000).toISOString().slice(0, 10);
const weekday = (iso: string) => LONG[new Date(at(iso) * 86_400_000).getUTCDay()];

/** "today", "tomorrow", "Friday", then a date once the weekday alone would be unclear. */
export function whenWord(due: string, today: string): string {
  const n = daysUntil(due, today);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  return n > 1 && n < 7 ? weekday(due) : fmtDay(due);
}

const SAT = new Set(['exam', 'quiz']); // you show up for these; everything else is handed in
const BIG = new Set(['exam', 'quiz', 'paper', 'project']);
export const matters = (i: ItemRow) => BIG.has(i.type ?? '') || (i.weight ?? 0) >= 10;
const openOn = (items: ItemRow[]) => items.filter((i) => i.status === 'open' && dueOn(i));
const KIND: Record<string, string> = { exam: 'Exam', quiz: 'Quiz', paper: 'Paper', project: 'Project' };
const brief = (i: ItemRow) => (i.title.length <= 26 ? i.title : KIND[i.type ?? ''] ?? 'Assignment');

/** The most important true thing about today, in one line. */
export function homeHeadline(items: ItemRow[], today: string): string {
  const open = openOn(items);
  const now = open.filter((i) => dueOn(i) === today);
  if (now.length === 1) return SAT.has(now[0].type ?? '') ? `${brief(now[0])} today.` : `${brief(now[0])} is due today.`;
  if (now.length) return `${countWord(now.length)} things due today.`;
  const next = open.filter((i) => matters(i) && daysUntil(dueOn(i)!, today) > 0 && daysUntil(dueOn(i)!, today) < 7).sort((a, b) => dueOn(a)!.localeCompare(dueOn(b)!))[0];
  if (next) return SAT.has(next.type ?? '') ? `${brief(next)} ${whenWord(dueOn(next)!, today)}.` : `${brief(next)} is due ${whenWord(dueOn(next)!, today)}.`;
  return 'Nothing due today.';
}

/** Exams, quizzes, papers and anything worth 10% or more in the next four weeks, soonest first. */
export function headsUp(items: ItemRow[], today: string, max = 4): ItemRow[] {
  return openOn(items)
    .filter((i) => matters(i) && daysUntil(dueOn(i)!, today) > 0 && daysUntil(dueOn(i)!, today) <= 28)
    .sort((a, b) => dueOn(a)!.localeCompare(dueOn(b)!) || (b.weight ?? 0) - (a.weight ?? 0))
    .slice(0, max);
}

export type Rec = { id: string; icon: IconName; title: string; why: string; to: string };
type Input = { items: ItemRow[]; classes: ClassRow[]; files: VaultFile[]; guides: { file_id: string; title: string }[]; today: string };

const pct = (i: ItemRow) => (i.weight ? `, and it’s ${i.weight}% of your grade` : '');

/** What to do next and why, most urgent first. At most three, so it stays a plan and not another list. */
export function recommend({ items, classes, files, guides, today }: Input, max = 3): Rec[] {
  const open = openOn(items).sort((a, b) => dueOn(a)!.localeCompare(dueOn(b)!));
  const left = (i: ItemRow) => daysUntil(dueOn(i)!, today);
  const name = (id: string) => { const c = classes.find((x) => x.id === id); return c?.code ?? c?.name ?? 'class'; };
  const recs: Rec[] = [];
  const used = new Set<string>();
  const add = (key: string, r: Rec) => { if (!used.has(key)) { used.add(key); recs.push(r); } };

  for (const i of open.filter((x) => left(x) === 1 && !SAT.has(x.type ?? '')).slice(0, 2))
    add(i.id, { id: `tonight-${i.id}`, icon: 'check', title: `Finish ${i.title}`, why: `It’s due tomorrow${pct(i)}.`, to: `/class/${i.class_id}` });

  const exam = open.find((x) => SAT.has(x.type ?? '') && left(x) >= 0 && left(x) <= 14);
  if (exam) {
    const cls = name(exam.class_id);
    const when = `${exam.title} is ${relativeDue(dueOn(exam)!, today).toLowerCase()}`;
    const made = new Set(guides.map((g) => g.file_id));
    const mine = files.filter((f) => f.class_id === exam.class_id && f.status === 'ready');
    const ready = readyToOrganize(mine, made);
    const guide = guides.find((g) => mine.some((f) => f.id === g.file_id));
    if (ready.length) add(exam.id, { id: `guide-${exam.id}`, icon: 'book', title: `Turn “${ready[0].title}” into a study guide`, why: `${when}.`, to: `/file/${ready[0].id}` });
    else if (guide) add(exam.id, { id: `review-${exam.id}`, icon: 'tutor', title: `Quiz yourself on ${cls}`, why: `${when}, and Sem can write questions from your files.`, to: `/practice?class=${exam.class_id}` });
    else add(exam.id, { id: `material-${exam.id}`, icon: 'upload', title: `Upload your ${cls} notes and slides`, why: `${when}, and there’s nothing to study from yet.`, to: '/add' });
  }

  const paper = open.find((x) => ['paper', 'project'].includes(x.type ?? '') && left(x) >= 2 && left(x) <= 21);
  if (paper) add(paper.id, { id: `start-${paper.id}`, icon: 'text', title: `${left(paper) <= 5 ? 'Work on' : 'Start'} ${paper.title}`, why: `It’s due ${whenWord(dueOn(paper)!, today)}${pct(paper)}.`, to: `/class/${paper.class_id}` });

  // A pile-up: three or more things in one day or the day after it, far enough off to do something about
  for (let d = 3; d <= 10; d++) {
    const pile = open.filter((x) => left(x) === d || left(x) === d + 1);
    const first = pile.find((x) => !SAT.has(x.type ?? '') && !used.has(x.id));
    if (pile.length < 3 || !first) continue;
    add(first.id, { id: `ahead-${first.id}`, icon: 'trend', title: `Get ahead on ${first.title}`, why: `${countWord(pile.length)} things land around ${fmtDay(addDays(today, d))}.`, to: `/class/${first.class_id}` });
    break;
  }

  // A syllabus alone can't explain anything or quiz anyone
  const thin = classes.find((c) => {
    const mine = files.filter((f) => f.class_id === c.id && f.status === 'ready');
    return mine.some((f) => f.doc_type === 'syllabus') && !mine.some((f) => f.doc_type !== 'syllabus');
  });
  if (thin && !recs.some((r) => r.id.startsWith('material-'))) add(`thin-${thin.id}`, { id: `thin-${thin.id}`, icon: 'upload', title: `Give Sem your ${thin.code ?? thin.name} slides or notes`, why: 'It only has the syllabus, so it can’t explain topics or quiz you yet.', to: '/add' });

  const vague = items.filter((i) => i.needs_confirmation && i.status === 'open').length;
  if (vague) add('dates', { id: 'dates', icon: 'calendar', title: vague === 1 ? 'Set one missing date' : `Set ${vague} missing dates`, why: 'The syllabus didn’t give an exact day.', to: '/semester' });

  if (!recs.length) {
    const next = open.find((x) => left(x) > 0 && left(x) <= 14 && !SAT.has(x.type ?? ''));
    if (next) add(next.id, { id: `early-${next.id}`, icon: 'check', title: `Get started on ${next.title}`, why: `Nothing’s urgent, and it’s due ${whenWord(dueOn(next)!, today)}.`, to: `/class/${next.class_id}` });
  }
  return recs.slice(0, max);
}
