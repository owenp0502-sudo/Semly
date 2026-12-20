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

/** Keeps only verified pieces; counts what was removed. */
export function verifyStudyNote(note: StudyNote, texts: Record<string, string>): StudyNote {
  let dropped = 0;
  const ok = (r: Ref) => {
    const pass = fuzzyContains(texts[r.source] ?? '', r.quote);
    if (!pass) dropped++;
    return pass;
  };
  const summary = note.summary.filter((s) => ok(s.ref));
  const sections = note.sections
    .map((s) => ({
      heading: s.heading,
      blocks: s.blocks
        .map((b): Block | null => {
          if (b.type === 'table') {
            const rows = b.rows.filter((r) => ok(r.ref));
            return rows.length ? { ...b, rows } : null;
          }
          if (b.type === 'steps') {
            const items = b.items.filter((it) => ok(it.ref));
            return items.length ? { ...b, items } : null;
          }
          return ok(b.ref) ? b : null;
        })
        .filter((b): b is Block => b !== null),
    }))
    .filter((s) => s.blocks.length > 0);
  return { ...note, summary, sections, dropped: note.dropped + dropped };
}
