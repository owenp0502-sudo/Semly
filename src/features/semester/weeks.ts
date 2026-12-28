export type Range = { start: string; end: string };

const DAY = 86400000;
const toUtc = (d: string) => {
  const [y, m, day] = d.split('-').map(Number);
  return Date.UTC(y, m - 1, day);
};
const fromUtc = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Monday on or before the date. */
function mondayOf(d: string): string {
  const t = toUtc(d);
  const dow = (new Date(t).getUTCDay() + 6) % 7; // Mon=0
  return fromUtc(t - dow * DAY);
}

export function termRange(termStart: string | null, termEnd: string | null, dueDates: string[]): Range | null {
  const sorted = [...dueDates].sort();
  const start = termStart ?? sorted[0];
  const end = termEnd ?? sorted[sorted.length - 1];
  if (!start || !end) return null;
  return { start: mondayOf(start), end };
}

export function todayIso(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
