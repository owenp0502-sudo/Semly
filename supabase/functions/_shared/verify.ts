// Evidence check for study notes: a piece survives only if its quote is found in the cited source's own transcription.
import type { Block, Ref, StudyNote } from './organize.ts';

const tokens = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u2018\u2019']/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);

/** Quotes must be at least two words or six characters long to count as evidence. */
function longEnough(q: string[]): boolean {
  return q.length >= 2 || (q[0]?.length ?? 0) >= 6;
}

function lcs(a: string[], b: string[]): number {
  const dp = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let prev = 0;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev + 1 : Math.max(dp[j], dp[j - 1]);
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** Case, spacing and punctuation-insensitive match; tolerates a few missing words (80% in order within a tight window). */
export function fuzzyContains(haystack: string, quote: string): boolean {
  const q = tokens(quote);
  if (!q.length || !longEnough(q)) return false;
  const h = tokens(haystack ?? '');
  if (!h.length) return false;
  const hs = ` ${h.join(' ')} `;
  if (hs.includes(` ${q.join(' ')} `)) return true;
  const need = Math.ceil(q.length * 0.8);
  if (q.length < 4) return false; // short quotes must match exactly
  const win = Math.ceil(q.length * 1.5);
  const starts = new Set([q[0], q[1]]);
  for (let i = 0; i < h.length; i++) {
    if (!starts.has(h[i])) continue;
    if (lcs(q, h.slice(i, i + win)) >= need) return true;
  }
  return false;
}

const STOP = new Set('the and for are but not you all any can had her was one our out has his how its may new now see two who did get let put say she too use that this with from they will what when which their there them then than been have were your into also more some such only over very each most other these those about would could should after before while where because between through during under above below being does just like make many much here upon onto via etc'.split(' '));
const stem = (w: string) => (w.length > 4 ? w.replace(/(ing|ed|es|s|e)$/, '') : w);
const isNum = (w: string) => /^\d/.test(w);
const content = (s: string) => tokens(s).filter((w) => isNum(w) || (w.length >= 3 && !STOP.has(w)));

/**
 * A claim may only restate its quote: every number in it must be in the quote, and at least
 * three quarters of its content words must appear there (abbreviations like "pres" count for "president").
 */
export function supports(claim: string, quote: string): boolean {
  const c = content(claim);
  if (!c.length) return true;
  const q = tokens(quote);
  if (c.filter(isNum).some((n) => !q.includes(n))) return false;
  const qs = q.map(stem);
  const hit = (w: string) => {
    const a = stem(w);
    return qs.some((b) => a === b || (Math.min(a.length, b.length) >= 3 && (a.startsWith(b) || b.startsWith(a))));
  };
  return c.filter(hit).length >= Math.ceil(c.length * 0.75);
}

/** The cited page's part of a transcription marked with [[page N]] lines; the whole text when it has no marks. */
export function pageText(text: string, page: number): string {
  const marks = [...(text ?? '').matchAll(/\[\[page (\d+)\]\]/gi)];
  if (!marks.length) return text ?? '';
  const i = marks.findIndex((m) => Number(m[1]) === page);
  if (i < 0) return '';
  const start = marks[i].index! + marks[i][0].length;
  return text.slice(start, i + 1 < marks.length ? marks[i + 1].index : undefined);
}

/** Keeps only verified pieces (quote on the cited page, claim restating the quote); counts what was removed. */
export function verifyStudyNote(note: StudyNote, texts: Record<string, string>): StudyNote {
  let dropped = 0;
  const ok = (r: Ref, claim: string) => {
    const pass = fuzzyContains(pageText(texts[r.source] ?? '', r.page), r.quote) && supports(claim, r.quote);
    if (!pass) dropped++;
    return pass;
  };
  const summary = note.summary.filter((s) => ok(s.ref, s.text));
  const sections = note.sections
    .map((s) => ({
      heading: s.heading,
      blocks: s.blocks
        .map((b): Block | null => {
          if (b.type === 'table') {
            const rows = b.rows.filter((r) => ok(r.ref, r.cells.join(' ')));
            return rows.length ? { ...b, rows } : null;
          }
          if (b.type === 'steps') {
            const items = b.items.filter((it) => ok(it.ref, it.text));
            return items.length ? { ...b, items } : null;
          }
          return ok(b.ref, claimOf(b)) ? b : null;
        })
        .filter((b): b is Block => b !== null),
    }))
    .filter((s) => s.blocks.length > 0);
  return { ...note, summary, sections, dropped: note.dropped + dropped };
}

function claimOf(b: Block): string {
  switch (b.type) {
    case 'point':
    case 'example':
      return b.text;
    case 'term':
      return `${b.term} ${b.definition}`;
    case 'figure':
      return b.caption;
    default:
      return '';
  }
}
