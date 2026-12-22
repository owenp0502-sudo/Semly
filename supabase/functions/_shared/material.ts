// Pure helpers for filing non-syllabus uploads. Shared by the ingest Edge Function and Jest.
import { parseDate } from './syllabus.ts';

export type DocType = 'lecture' | 'notes' | 'assignment' | 'study_guide' | 'exam' | 'announcement' | 'other';
export type Folder = 'lectures' | 'notes' | 'assignments' | 'unsorted';
export type Material = {
  docType: DocType;
  title: string;
  date: string | null;
  topics: string[];
  text: string;
  classHint: { code: string | null; name: string | null } | null;
  dateChanges: { itemTitle: string; newDate: string }[];
};

const DOC_TYPES: DocType[] = ['lecture', 'notes', 'assignment', 'study_guide', 'exam', 'announcement', 'other'];
export const MAX_TEXT = 60000;

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

export function normalizeMaterial(raw: unknown): Material {
  const r = obj(raw);
  const hint = obj(r.classHint);
  const code = str(hint.code);
  const name = str(hint.name);
  return {
    docType: DOC_TYPES.includes(r.docType as DocType) ? (r.docType as DocType) : 'other',
    title: str(r.title) ?? 'Untitled',
    date: parseDate(r.date),
    topics: arr(r.topics).map(str).filter((t): t is string => !!t).map((t) => t.toLowerCase()).slice(0, 8),
    text: (str(r.text) ?? '').slice(0, MAX_TEXT),
    classHint: code || name ? { code, name } : null,
    dateChanges: arr(r.dateChanges)
      .map((c) => ({ itemTitle: str(obj(c).itemTitle), newDate: parseDate(obj(c).newDate) }))
      .filter((c): c is { itemTitle: string; newDate: string } => !!c.itemTitle && !!c.newDate),
  };
}

const norm = (s: string | null | undefined) => (s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

function within1(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

type ClassLite = { id: string; code: string | null; name: string };

/** Files automatically only on an exact code or name match; a single near match is only suggested. */
export function matchClass(hint: Material['classHint'], classes: ClassLite[]): { classId: string | null; suggestedClassId: string | null } {
  const none = { classId: null, suggestedClassId: null };
  if (!hint || !classes.length) return none;
  const hc = norm(hint.code);
  const hn = norm(hint.name);
  const exact = classes.find((c) => (hc && norm(c.code) === hc) || (hn && (norm(c.name) === hn || norm(c.code) === hn)));
  if (exact) return { classId: exact.id, suggestedClassId: null };
  const near = classes.filter((c) => {
    const cc = norm(c.code);
    const cn = norm(c.name);
    return (hc && cc && within1(hc, cc)) || (hn && cn && (cn.includes(hn) || hn.includes(cn)));
  });
  return near.length === 1 ? { classId: null, suggestedClassId: near[0].id } : none;
}

export function folderFor(docType: DocType, hasClass: boolean): Folder {
  if (!hasClass) return 'unsorted';
  if (docType === 'lecture') return 'lectures';
  if (docType === 'assignment' || docType === 'exam') return 'assignments';
  return 'notes';
}

const KIND_OF_FOLDER: Record<string, DocType[]> = { lectures: ['lecture'], notes: ['notes', 'study_guide', 'announcement', 'other'], assignments: ['assignment', 'exam'] };

/**
 * What a file counts as once it is in a folder. Lectures, Notes and Assignments correct a wrong guess;
 * other folders, and scanned syllabi, keep what the file already is.
 */
export function kindIn(folder: string, docType: string | null): string | null {
  const kinds = KIND_OF_FOLDER[folder];
  if (!kinds || docType === 'syllabus') return docType;
  return kinds.includes(docType as DocType) ? docType : kinds[0];
}

export type Stored = { class_id: string | null; folder: string; sorted_by: string | null };

/** Where a scanned file goes. A place the student chose always wins; an unset folder is still Semly's to pick. */
export function placeFile(
  now: Stored,
  docType: DocType,
  match: { classId: string | null; suggestedClassId: string | null },
): { classId: string | null; suggestedClassId: string | null; folder: string; docType: string } {
  if (now.sorted_by !== 'student') return { ...match, folder: folderFor(docType, !!match.classId), docType };
  if (!now.class_id) return { classId: null, suggestedClassId: match.classId ?? match.suggestedClassId, folder: 'unsorted', docType };
  const folder = now.folder === 'unsorted' ? folderFor(docType, true) : now.folder;
  return { classId: now.class_id, suggestedClassId: null, folder, docType: kindIn(folder, docType) ?? docType };
}

/** A mentioned date change becomes a suggestion only when it points at exactly one item and actually moves it. */
export function matchDateChanges(
  changes: Material['dateChanges'],
  items: { id: string; title: string; due_at: string | null }[],
): { itemId: string; oldValue: string | null; newValue: string }[] {
  const out: { itemId: string; oldValue: string | null; newValue: string }[] = [];
  for (const ch of changes) {
    const t = ch.itemTitle.toLowerCase().trim();
    const exact = items.filter((i) => i.title.toLowerCase().trim() === t);
    const hits = exact.length ? exact : items.filter((i) => i.title.toLowerCase().includes(t) || t.includes(i.title.toLowerCase()));
    if (hits.length !== 1) continue;
    const old = hits[0].due_at?.slice(0, 10) ?? null;
    if (old === ch.newDate) continue;
    out.push({ itemId: hits[0].id, oldValue: old, newValue: ch.newDate });
  }
  return out;
}
