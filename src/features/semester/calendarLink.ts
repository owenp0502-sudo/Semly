const base = () => `${process.env.EXPO_PUBLIC_SUPABASE_URL ?? ''}/functions/v1/calendar`;

export const calendarUrl = (token: string) => `${base()}?token=${token}`;
export const webcalUrl = (token: string) => calendarUrl(token).replace(/^https?:\/\//, 'webcal://');
export const googleCalendarUrl = (token: string) => `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcalUrl(token))}`;
