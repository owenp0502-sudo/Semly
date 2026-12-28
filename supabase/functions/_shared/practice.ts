// What a practice set is written from: the student's own class material, never the syllabus.
import type { Passage } from './ask.ts';
import { keyed, type Evidence } from './grounded.ts';

export const MAX_TOPIC = 120;
const MAX_CHARS = 24_000;

/** Up to n passages, taking turns between files so one long deck doesn't crowd out the rest. */
export function spread(passages: Passage[], n: number, rand: () => number = Math.random): Passage[] {
  const byFile = new Map<string, Passage[]>();
  for (const p of passages) if (p.content.trim().length >= 40) byFile.set(p.file_id, [...(byFile.get(p.file_id) ?? []), p]);
  const piles = [...byFile.values()].map((list) => {
    // A run of neighbouring pages from a random place: enough context to ask a real question
    const from = Math.floor(rand() * list.length);
    return [...list.slice(from), ...list.slice(0, from)];
  });
  const out: Passage[] = [];
  let room = MAX_CHARS;
  while (out.length < n && room > 0 && piles.some((p) => p.length)) {
    for (const pile of piles) {
      const p = pile.shift();
      if (!p || out.length >= n || room <= 0) continue;
      out.push(p);
      room -= p.content.length;
    }
  }
  return out;
}

export const practiceEvidence = (passages: Passage[], classId: string): Evidence[] =>
  keyed(passages.map((p) => ({ kind: 'page' as const, fileId: p.file_id, title: p.title ?? 'Untitled', page: p.page, text: p.content, classId })));
