// Pure ICS builder shared by the calendar Edge Function and Jest.
export type IcsItem = { id: string; title: string; classCode: string | null; dueOn: string; weight: number | null };

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const compact = (d: string) => d.replace(/-/g, '');

function nextDay(d: string): string {
  const [y, m, day] = d.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day + 1));
  return dt.toISOString().slice(0, 10);
}

/** Folds lines longer than 75 octets, as RFC 5545 requires. */
function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = ' ' + rest.slice(74);
  }
  out.push(rest);
  return out.join('\r\n');
}

export function buildIcs(items: IcsItem[], calName: string, stamp = '20270101T000000Z'): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Semly//Semester//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc(calName)}`];
  for (const it of items) {
    const summary = `${it.classCode ? it.classCode + ': ' : ''}${it.title}${it.weight !== null ? ` (${it.weight}%)` : ''}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${it.id}@semly.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(it.dueOn)}`,
      `DTEND;VALUE=DATE:${compact(nextDay(it.dueOn))}`,
      `SUMMARY:${esc(summary)}`,
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
