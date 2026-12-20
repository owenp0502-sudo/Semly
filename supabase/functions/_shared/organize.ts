// Pure normalization of an AI-organized note. Shared by the organize Edge Function and Jest.
export type Depth = 0 | 1 | 2 | 3;
export type OrganizedLine = { text: string; depth: Depth };
export type OrganizedSection = { heading: string; lines: OrganizedLine[]; pages: number[] };
export type Organized = { title: string; sections: OrganizedSection[] };

export const MAX_SECTIONS = 40;

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

export function normalizeOrganized(raw: unknown, pageCount: number): Organized {
  const r = obj(raw);
  const pages = Math.max(1, pageCount);
  let sections: OrganizedSection[] = arr(r.sections)
    .map((s) => {
      const o = obj(s);
      const lines = arr(o.lines)
        .map((l) => {
          const lo = obj(l);
          const text = str(lo.text);
          if (!text) return null;
          const d = Number(lo.depth);
          const depth = (Number.isFinite(d) ? Math.min(3, Math.max(0, Math.round(d))) : 0) as Depth;
          return { text, depth };
        })
        .filter((l): l is OrganizedLine => l !== null);
      const valid = arr(o.pages).map(Number).filter((p) => Number.isInteger(p) && p >= 1 && p <= pages);
      return { heading: str(o.heading) ?? 'Notes', lines, pages: valid.length ? [...new Set(valid)] : [1] };
    })
    .filter((s) => s.lines.length > 0);

  if (!sections.length) return { title: 'Notes', sections: [] };

  if (sections.length > MAX_SECTIONS) {
    const rest = sections.slice(MAX_SECTIONS - 1);
    sections = [
      ...sections.slice(0, MAX_SECTIONS - 1),
      {
        heading: 'More',
        lines: rest.flatMap((s) => [{ text: s.heading, depth: 0 as Depth }, ...s.lines.map((l) => ({ ...l, depth: Math.min(3, l.depth + 1) as Depth }))]),
        pages: [...new Set(rest.flatMap((s) => s.pages))].sort((a, b) => a - b),
      },
    ];
  }
  return { title: str(r.title) ?? 'Notes', sections };
}

/** Plain-text dash outline, used as the note's text for chat and the tutor. */
export function toOutline(o: Organized | StudyNote): string {
  if (isStudyNote(o)) return outlineV2(o);
  const parts = [o.title, ''];
  o.sections.forEach((s, i) => {
    if (i) parts.push('');
    parts.push(s.heading);
    for (const l of s.lines) parts.push(`${'  '.repeat(l.depth)}– ${l.text}`);
  });
  return parts.join('\n') + '\n';
}

// ---- Version 2: evidence-checked study notes ----

export type Ref = { source: string; page: number; quote: string };
/** A source the note may cite; images: false when its pages are not images (typed text, an unrendered PDF), so nothing can be cropped. */
export type Src = { key: string; pages: number; images?: boolean };
export type Box = [number, number, number, number];
export type Block =
  | { type: 'point'; text: string; depth: Depth; ref: Ref }
  | { type: 'term'; term: string; definition: string; ref: Ref }
  | { type: 'example'; text: string; ref: Ref }
  | { type: 'figure'; caption: string; ref: Ref; box: Box }
  | { type: 'table'; columns: string[]; rows: { cells: string[]; ref: Ref }[] }
  | { type: 'steps'; items: { text: string; ref: Ref }[] };
export type StudySection = { heading: string; blocks: Block[] };
export type StudyNote = { version: 2; title: string; summary: { text: string; ref: Ref }[]; sections: StudySection[]; dropped: number };

export function isStudyNote(n: unknown): n is StudyNote {
  return !!n && typeof n === 'object' && (n as { version?: unknown }).version === 2;
}

function normRef(v: unknown, sources: Src[]): Ref | null {
  const o = obj(v);
  const source = str(o.source);
  const page = Number(o.page);
  const quote = str(o.quote);
  const src = sources.find((s) => s.key === source);
  if (!src || !quote || !Number.isInteger(page) || page < 1 || page > src.pages) return null;
  return { source: src.key, page, quote };
}

function normBox(v: unknown): Box | null {
  const b = arr(v).map(Number);
  if (b.length !== 4 || b.some((n) => !Number.isFinite(n) || n < 0 || n > 1000)) return null;
  const [ymin, xmin, ymax, xmax] = b;
  if (ymax - ymin < 40 || xmax - xmin < 40) return null;
  return [ymin, xmin, ymax, xmax];
}

function normBlock(v: unknown, sources: Src[]): Block | null {
  const o = obj(v);
  const ref = () => normRef(o.ref, sources);
  switch (o.type) {
    case 'point': {
      const text = str(o.text);
      const r = ref();
      const d = Number(o.depth);
      return text && r ? { type: 'point', text, ref: r, depth: (Number.isFinite(d) ? Math.min(3, Math.max(0, Math.round(d))) : 0) as Depth } : null;
    }
    case 'term': {
      const term = str(o.term);
      const definition = str(o.definition);
      const r = ref();
      return term && definition && r ? { type: 'term', term, definition, ref: r } : null;
    }
    case 'example': {
      const text = str(o.text);
      const r = ref();
      return text && r ? { type: 'example', text, ref: r } : null;
    }
    case 'figure': {
      const caption = str(o.caption);
      const r = ref();
      const box = normBox(o.box);
      const images = sources.find((s) => s.key === r?.source)?.images !== false;
      return caption && r && box && images ? { type: 'figure', caption, ref: r, box } : null;
    }
    case 'table': {
      const columns = arr(o.columns).map(str).filter((c): c is string => !!c);
      const rows = arr(o.rows)
        .map((row) => {
          const ro = obj(row);
          const cells = arr(ro.cells).map((c) => str(c) ?? '');
          const r = normRef(ro.ref, sources);
          return r && cells.some(Boolean) ? { cells: cells.slice(0, columns.length || cells.length), ref: r } : null;
        })
        .filter((r): r is { cells: string[]; ref: Ref } => r !== null);
      return columns.length >= 2 && rows.length ? { type: 'table', columns, rows } : null;
    }
    case 'steps': {
      const items = arr(o.items)
        .map((it) => {
          const io = obj(it);
          const text = str(io.text);
          const r = normRef(io.ref, sources);
          return text && r ? { text, ref: r } : null;
        })
        .filter((i): i is { text: string; ref: Ref } => i !== null);
      return items.length ? { type: 'steps', items } : null;
    }
    default:
      return null;
  }
}

export function normalizeStudyNote(raw: unknown, sources: Src[]): StudyNote {
  const r = obj(raw);
  const summary = arr(r.summary)
    .map((s) => {
      const o = obj(s);
      const text = str(o.text);
      const ref = normRef(o.ref, sources);
      return text && ref ? { text, ref } : null;
    })
    .filter((s): s is { text: string; ref: Ref } => s !== null)
    .slice(0, 3);
  const sections = arr(r.sections)
    .map((s) => {
      const o = obj(s);
      return { heading: str(o.heading) ?? 'Notes', blocks: arr(o.blocks).map((b) => normBlock(b, sources)).filter((b): b is Block => b !== null) };
    })
    .filter((s) => s.blocks.length > 0)
    .slice(0, MAX_SECTIONS);
  return { version: 2, title: str(r.title) ?? 'Notes', summary, sections, dropped: 0 };
}

function outlineV2(n: StudyNote): string {
  const out = [n.title, ''];
  for (const s of n.summary) out.push(s.text);
  if (n.summary.length) out.push('');
  n.sections.forEach((s, i) => {
    if (i) out.push('');
    out.push(s.heading);
    for (const b of s.blocks) {
      if (b.type === 'point') out.push(`${'  '.repeat(b.depth)}– ${b.text}`);
      else if (b.type === 'term') out.push(`${b.term}: ${b.definition}`);
      else if (b.type === 'example') out.push(`Example: ${b.text}`);
      else if (b.type === 'figure') out.push(`[Figure] ${b.caption}`);
      else if (b.type === 'table') {
        out.push(b.columns.join(' | '));
        for (const r of b.rows) out.push(r.cells.join(' | '));
      } else b.items.forEach((it, k) => out.push(`${k + 1}. ${it.text}`));
    }
  });
  return out.join('\n') + '\n';
}

// ---- Sources for a study note: the note itself plus up to two related files from the same class ----

export const MAX_SOURCE_PAGES = 20;
const STUDY_KINDS = new Set(['lecture', 'notes', 'study_guide']);

export type SourceFile = {
  id: string;
  class_id: string | null;
  doc_type: string | null;
  status: string;
  topics: string[] | null;
  page_paths: string[] | null;
  text: string | null;
  created_at: string;
};
export type PickedSource<F extends SourceFile> = { key: string; file: F; pages: number };

/** Pages a file has: its page images, else the [[page N]] marks in its transcription, else one. */
export function pageCount(f: Pick<SourceFile, 'page_paths' | 'text'>): number {
  if (f.page_paths?.length) return f.page_paths.length;
  const marks = (f.text ?? '').match(/\[\[page \d+\]\]/gi)?.length ?? 0;
  return Math.max(1, marks);
}

export function pickSources<F extends SourceFile>(note: F, candidates: F[]): PickedSource<F>[] {
  const out: PickedSource<F>[] = [{ key: 'A', file: note, pages: Math.min(pageCount(note), MAX_SOURCE_PAGES) }];
  if (!note.class_id) return out;
  const mine = new Set((note.topics ?? []).map((t) => t.toLowerCase().trim()));
  const ranked = candidates
    .filter((c) => c.id !== note.id && c.class_id === note.class_id && c.status === 'ready' && STUDY_KINDS.has(c.doc_type ?? ''))
    .map((c) => ({ c, shared: (c.topics ?? []).filter((t) => mine.has(t.toLowerCase().trim())).length }))
    .filter((x) => x.shared > 0)
    .sort((a, b) => b.shared - a.shared || b.c.created_at.localeCompare(a.c.created_at));
  let used = out[0].pages;
  for (const { c } of ranked) {
    if (out.length === 3) break;
    const pages = pageCount(c);
    if (used + pages > MAX_SOURCE_PAGES) continue;
    out.push({ key: 'ABC'[out.length], file: c, pages });
    used += pages;
  }
  return out;
}
