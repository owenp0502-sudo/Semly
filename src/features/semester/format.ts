const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WORDS = ['Nothing', 'One thing', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

/** "2027-03-15" → "Mon, Mar 15", read as a calendar date (no timezone shift). */
export function fmtDay(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${DAYS[dt.getUTCDay()]}, ${MONTHS[m - 1]} ${d}`;
}

export function countWord(n: number): string {
  return n <= 10 ? WORDS[n] : String(n);
}

/** Headline for the Today screen. */
export function dueHeadline(n: number): string {
  if (n === 0) return 'Nothing due this week.';
  if (n === 1) return 'One thing due this week.';
  return `${countWord(n)} things due this week.`;
}
