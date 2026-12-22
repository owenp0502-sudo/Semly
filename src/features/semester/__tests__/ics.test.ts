import { buildIcs } from '../../../../supabase/functions/_shared/ics';

const ics = buildIcs([{ id: 'abc', title: 'Midterm; part 1, essays', classCode: 'PLS 2010', dueOn: '2027-03-15', weight: 25 }], 'Semly');

test('wraps a valid calendar', () => {
  expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
  expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
});

test('all-day events', () => {
  expect(ics).toContain('DTSTART;VALUE=DATE:20270315');
  expect(ics).toContain('DTEND;VALUE=DATE:20270316');
});

test('escapes text and builds the summary', () => {
  expect(ics).toContain('SUMMARY:PLS 2010: Midterm\\; part 1\\, essays (25%)');
});
