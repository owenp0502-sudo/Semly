import { AI_NAME } from './ai';

/** Questions about Sem itself, or things Sem does rather than looks up. Everything else goes to the files. */
export type Intent = { kind: 'about' } | { kind: 'plan' } | { kind: 'news' } | { kind: 'practice'; topic: string | null };

const YOU = `(you|${AI_NAME}|semly|this|this app|it)`;
const ABOUT = new RegExp(
  [
    `^(hi|hey|hello|yo|sup|thanks|thank you|good (morning|afternoon|evening))( there| ${AI_NAME})?$`,
    `^(so )?(what|how) (all )?(can|could|do|does|would|will) ${YOU} (even |actually )?(do|help|work|offer)( me)?( for me| for us| with| me with| with my classes| exactly| to help( me)?)*$`,
    `^(so )?(what|how) (can|could) i (do|ask|use)( with)?( ${YOU})?( here| for)?$`,
    `^(who|what)( are|'s| is) ${YOU}( for)?$`,
    `^what('s| is) your name$`,
    `^(can|could) ${YOU} help( me)?( out| with my classes)?$`,
    '^help( me)?$',
  ].join('|'), 'i');

const PRACTICE = /\b(quiz|test|drill) me\b|\bpractice (questions?|problems?|quiz(zes)?|tests?|exam)\b|\b(make|give|write)( me)? (a |some |an? )?(quiz|practice|flash ?cards?)\b|^(let'?s )?practice\b/i;
const ASKS_FACT = /^(when|where|who|is|are|does|do we|did|how many|how much|what'?s|what is|will)\b/i;
const PLAN = /^(what|which|where)\b.*\b(should|do|can) i\b.*\b(do|work on|study|start|begin|focus|first|next|today|tonight|this week)\b|^(help me )?(plan|organi[sz]e) (my|the|out my) (day|week|time|study)|^what('?s| is) (next|important|urgent|first)( today| this week)?$|^what now$/i;
const NARROW = /\b(if|when|about|for (the|my|this))\b/i;
const NEWS = /\b(moved|pushed (back|to|up)|postponed|rescheduled|cancell?ed|is now (on|due|worth))\b/i;

export function intentOf(raw: string): Intent | null {
  const q = raw.trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
  const bare = q.replace(/[,!?.]+/g, '').trim();
  if (ABOUT.test(bare)) return { kind: 'about' };
  if (PRACTICE.test(q) && !ASKS_FACT.test(q)) {
    const topic = /\b(?:on|about|over|from|for|covering)\s+(.+)$/i.exec(bare)?.[1]?.replace(/^(my|the|our)\s+/i, '').trim();
    return { kind: 'practice', topic: topic && !/^(me|it|this|that|class|classes|notes|slides|exam|midterm|final|test|quiz)$/i.test(topic) ? topic.slice(0, 120) : null };
  }
  if (PLAN.test(bare) && !NARROW.test(bare)) return { kind: 'plan' };
  if (NEWS.test(q) && !q.includes('?') && !ASKS_FACT.test(q) && !/^(what|which|how|has|have|was|were|can)\b/i.test(q)) return { kind: 'news' };
  return null;
}
