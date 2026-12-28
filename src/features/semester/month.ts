const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export type Month = { label: string; weeks: (string | null)[][] };

/** The month holding a YYYY-MM-DD date, as Sunday-first weeks; days outside the month are null. */
export function monthOf(date: string): Month {
  const [y, m] = date.split('-').map(Number);
  const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => iso(y, m, i + 1))];
  while (cells.length % 7) cells.push(null);
  return { label: `${MONTHS[m - 1]} ${y}`, weeks: Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7)) };
}

/** The first day of the month n months away. */
export function shiftMonth(date: string, n: number): string {
  const [y, m] = date.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
}

const addDay = (date: string, n: number) => {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
};
const dow = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

/** Every week that touches the term, Sunday first, with no gaps between months. */
export function termWeeks(start: string, end: string): string[][] {
  const out: string[][] = [];
  const last = end < start ? start : end;
  for (let w = addDay(start, -dow(start)); w <= last && out.length < 60; w = addDay(w, 7)) out.push(Array.from({ length: 7 }, (_, i) => addDay(w, i)));
  return out;
}

/** How tall each row can be so all of them fit in the space left on the screen. */
export const fitRow = (space: number, rows: number, min: number, max: number) => Math.max(min, Math.min(max, Math.floor(space / Math.max(1, rows))));

export const shortMonth = (date: string) => MONTHS[Number(date.slice(5, 7)) - 1].slice(0, 3);
