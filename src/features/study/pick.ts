import type { VaultFile } from '@/features/vault/model';
import { dueOn, type ItemRow } from '@/features/semester/useSemester';

const NOTE_KINDS = new Set(['notes', 'lecture', 'study_guide']);

/** The soonest exam that is still ahead and not done. */
export function nextExam(items: ItemRow[], today: string): ItemRow | null {
  return (
    items
      .filter((i) => i.type === 'exam' && i.status === 'open' && dueOn(i) && dueOn(i)! >= today)
      .sort((a, b) => dueOn(a)!.localeCompare(dueOn(b)!))[0] ?? null
  );
}

/** Notes and slides Semly has read but not turned into a study guide yet; the exam's class first. */
export function readyToOrganize(files: VaultFile[], made: Set<string>, classId?: string | null): VaultFile[] {
  return files
    .filter((f) => f.status === 'ready' && NOTE_KINDS.has(f.doc_type ?? '') && !made.has(f.id))
    .sort((a, b) => Number(b.class_id === classId && !!classId) - Number(a.class_id === classId && !!classId));
}
