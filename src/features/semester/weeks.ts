export type RulerWeek = { n: number; start: string; marks: ('small' | 'tall')[]; isCurrent: boolean; isPast: boolean };
export type Range = { start: string; end: string };

const DAY = 86400000;
const toUtc = (d: string) => {
  const [y, m, day] = d.split('-').map(Number);
  return Date.UTC(y, m - 1, day);
};
const fromUtc = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Monday on or before the date. */
export function mondayOf(d: string): string {
  const t = toUtc(d);
  const dow = (new Date(t).getUTCDay() + 6) % 7; // Mon=0
  return fromUtc(t - dow * DAY);
}

export function weekOf(date: string, start: string): number {
  return Math.floor((toUtc(date) - toUtc(mondayOf(start))) / (7 * DAY)) + 1;
}

export function termRange(termStart: string | null, termEnd: string | null, dueDates: string[]): Range | null {
  const sorted = [...dueDates].sort();
  const start = termStart ?? sorted[0];
  const end = termEnd ?? sorted[sorted.length - 1];
  if (!start || !end) return null;
  return { start: mondayOf(start), end };
}

export function buildRuler(items: { dueOn: string | null; weight: number | null }[], range: Range, today: string): RulerWeek[] {
  const count = Math.max(1, weekOf(range.end, range.start));
  const weeks: RulerWeek[] = Array.from({ length: count }, (_, i) => ({
    n: i + 1,
    start: fromUtc(toUtc(range.start) + i * 7 * DAY),
    marks: [],
    isCurrent: false,
    isPast: false,
  }));
  const now = weekOf(today, range.start);
  for (const w of weeks) {
    w.isCurrent = w.n === now;
    w.isPast = w.n < now;
  }
  for (const it of [...items].filter((i) => i.dueOn).sort((a, b) => a.dueOn!.localeCompare(b.dueOn!))) {
    const n = weekOf(it.dueOn!, range.start);
    const w = weeks[n - 1];
    if (w) w.marks.push((it.weight ?? 0) >= 10 ? 'tall' : 'small');
  }
  return weeks;
}

export function heaviestWeek(weeks: RulerWeek[]): number | null {
  let best: RulerWeek | null = null;
  for (const w of weeks) if (w.marks.length > 0 && (!best || w.marks.length > best.marks.length)) best = w;
  return best ? best.n : null;
}

export function todayIso(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
