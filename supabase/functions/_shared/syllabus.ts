// Pure normalization of the AI's syllabus JSON. Shared by the ingest Edge Function and Jest.
// Rule: never invent data. Anything unclear is kept but flagged needsConfirmation.

export type ItemType = 'exam' | 'paper' | 'assignment' | 'quiz' | 'project' | 'reading' | 'other';
export type PolicyKind = 'late' | 'drops' | 'attendance' | 'ai' | 'grading' | 'other';

export type Extraction = {
  isSyllabus: boolean;
  term: { name: string | null; startsOn: string | null; endsOn: string | null };
  course: {
    code: string | null;
    name: string;
    meeting: string | null;
    professor: { name: string | null; email: string | null; office: string | null; officeHours: string | null };
  };
  categories: { name: string; weight: number }[];
  items: { title: string; type: ItemType; dueOn: string | null; week: number | null; weight: number | null; needsConfirmation: boolean }[];
  policies: { kind: PolicyKind; text: string }[];
};

const ITEM_TYPES: ItemType[] = ['exam', 'paper', 'assignment', 'quiz', 'project', 'reading', 'other'];
const POLICY_KINDS: PolicyKind[] = ['late', 'drops', 'attendance', 'ai', 'grading', 'other'];

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

export function parseDate(v: unknown): string | null {
  const s = str(v);
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? s : null;
}

function parseNumber(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const s = str(v);
  if (!s) return null;
  const n = parseFloat(s.replace('%', ''));
  return Number.isFinite(n) ? n : null;
}

function weekFrom(v: unknown): number | null {
  if (typeof v === 'number' && Number.isInteger(v) && v > 0 && v < 30) return v;
  const m = str(v)?.match(/week\s*(\d{1,2})/i);
  return m ? Number(m[1]) : null;
}

const EMPTY: Extraction = {
  isSyllabus: false,
  term: { name: null, startsOn: null, endsOn: null },
  course: { code: null, name: '', meeting: null, professor: { name: null, email: null, office: null, officeHours: null } },
  categories: [],
  items: [],
  policies: [],
};

export function normalizeExtraction(raw: unknown): Extraction {
  const r = obj(raw);
  if (r.isSyllabus !== true) return structuredCloneSafe(EMPTY);

  const term = obj(r.term);
  const course = obj(r.course);
  const prof = obj(course.professor);

  let categories = arr(r.categories)
    .map((c) => ({ name: str(obj(c).name), weight: parseNumber(obj(c).weight) }))
    .filter((c): c is { name: string; weight: number } => !!c.name && c.weight !== null && c.weight >= 0);
  const total = categories.reduce((s, c) => s + c.weight, 0);
  const decimals = categories.length > 0 && total > 0 && total <= 1.0001;
  if (decimals) categories = categories.map((c) => ({ ...c, weight: Math.round(c.weight * 1000) / 10 }));

  const items = arr(r.items)
    .map((i) => {
      const o = obj(i);
      const title = str(o.title);
      if (!title) return null;
      const rawDue = o.dueOn ?? o.due ?? o.date;
      const dueOn = parseDate(rawDue);
      const week = weekFrom(o.week) ?? weekFrom(rawDue);
      let weight = parseNumber(o.weight);
      if (weight !== null && decimals && weight <= 1) weight = Math.round(weight * 1000) / 10;
      const type = ITEM_TYPES.includes(o.type as ItemType) ? (o.type as ItemType) : 'other';
      const needsConfirmation = o.uncertain === true || dueOn === null;
      return { title, type, dueOn, week, weight, needsConfirmation };
    })
    .filter((i): i is Extraction['items'][number] => i !== null);

  const policies = arr(r.policies)
    .map((p) => {
      const o = obj(p);
      const text = str(o.text);
      if (!text) return null;
      return { kind: POLICY_KINDS.includes(o.kind as PolicyKind) ? (o.kind as PolicyKind) : 'other', text };
    })
    .filter((p): p is Extraction['policies'][number] => p !== null);

  return {
    isSyllabus: true,
    term: { name: str(term.name), startsOn: parseDate(term.startsOn), endsOn: parseDate(term.endsOn) },
    course: {
      code: str(course.code),
      name: str(course.name) ?? str(course.code) ?? 'Untitled class',
      meeting: str(course.meeting),
      professor: { name: str(prof.name), email: str(prof.email), office: str(prof.office), officeHours: str(prof.officeHours) },
    },
    categories,
    items,
    policies,
  };
}

function structuredCloneSafe(e: Extraction): Extraction {
  return JSON.parse(JSON.stringify(e));
}

type Kept = { id: string; title: string; due_at: string | null };
/** A re-scan meets deadlines the student added or edited: theirs stay, a different date is only suggested, the rest are new. */
export function mergeKept<T extends { title: string; dueOn: string | null }>(found: T[], kept: Kept[]): { fresh: T[]; differ: { itemId: string; old: string | null; to: string }[] } {
  const name = (s: string) => s.trim().toLowerCase();
  const day = (k: Kept) => k.due_at?.slice(0, 10) ?? null;
  const left = [...kept];
  const take = (test: (k: Kept) => boolean) => { const i = left.findIndex(test); return i < 0 ? null : left.splice(i, 1)[0]; };
  // Same name and date first, so five "Quiz" rows pair up with the right days
  const rest = found.filter((f) => !take((k) => name(k.title) === name(f.title) && day(k) === f.dueOn));
  const repeats = (t: string) => found.filter((f) => name(f.title) === name(t)).length > 1;
  const fresh: T[] = [];
  const differ: { itemId: string; old: string | null; to: string }[] = [];
  for (const f of rest) {
    const k = take((x) => name(x.title) === name(f.title));
    if (!k) fresh.push(f);
    else if (f.dueOn && !repeats(f.title)) differ.push({ itemId: k.id, old: day(k), to: f.dueOn });
  }
  return { fresh, differ };
}
