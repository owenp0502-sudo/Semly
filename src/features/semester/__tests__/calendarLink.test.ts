import { calendarUrl, googleCalendarUrl, webcalUrl } from '../calendarLink';

test('calendar links', () => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://abc.supabase.co';
  expect(calendarUrl('t0k')).toBe('https://abc.supabase.co/functions/v1/calendar?token=t0k');
  expect(webcalUrl('t0k')).toBe('webcal://abc.supabase.co/functions/v1/calendar?token=t0k');
  expect(googleCalendarUrl('t0k')).toBe('https://calendar.google.com/calendar/r?cid=' + encodeURIComponent('webcal://abc.supabase.co/functions/v1/calendar?token=t0k'));
});
