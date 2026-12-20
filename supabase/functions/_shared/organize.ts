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
export function toOutline(o: Organized): string {
  const parts = [o.title, ''];
  o.sections.forEach((s, i) => {
    if (i) parts.push('');
    parts.push(s.heading);
    for (const l of s.lines) parts.push(`${'  '.repeat(l.depth)}– ${l.text}`);
  });
  return parts.join('\n') + '\n';
}
