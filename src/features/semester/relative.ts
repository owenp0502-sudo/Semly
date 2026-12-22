const day = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86_400_000;

/** How far away a YYYY-MM-DD date is from today, in plain words. */
export function relativeDue(due: string, today: string): string {
  const d = Math.round(day(due) - day(today));
  if (d < 0) return 'Overdue';
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  if (d < 14) return `In ${d} days`;
  return `In ${Math.round(d / 7)} weeks`;
}

/** The YYYY-MM-DD date n days before the given one. */
export const daysBefore = (iso: string, n: number): string => new Date((day(iso) - n) * 86_400_000).toISOString().slice(0, 10);
