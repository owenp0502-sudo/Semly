import type { ReminderLead } from '@/lib/types';
import type { Answers } from './state';

export type Tailored = {
  reminderLead: ReminderLead;
  todayFocus: 'exams' | 'deadlines';
  heavyWeekNote: boolean;
  offerLeads: ('tutor' | 'chat')[];
  summary: string[];
};

const LEAD_LINE: Record<ReminderLead, string> = {
  day: 'Reminders the day before anything is due',
  few_days: 'Reminders a few days before deadlines, and earlier for big exams',
  week: 'A heads-up a week before every deadline',
};

export function tailor(a: Answers): Tailored {
  const reminderLead = a.reminderLead ?? 'few_days';
  const studyFocused =
    a.goals.includes('exams') || a.struggles.includes('studying') || a.struggles.includes('understanding');
  const todayFocus = a.goals.includes('exams') ? 'exams' : 'deadlines';
  const heavyWeekNote = a.workHours === '10to20' || a.workHours === '20plus';
  const offerLeads: Tailored['offerLeads'] = studyFocused ? ['tutor', 'chat'] : ['chat', 'tutor'];

  const summary = [LEAD_LINE[reminderLead]];
  summary.push(
    studyFocused
      ? 'Practice questions built from your own class material'
      : 'Every deadline from your syllabi in one calendar',
  );
  if (heavyWeekNote) summary.push('A warning before heavy weeks, so work and school don’t collide');

  return { reminderLead, todayFocus, heavyWeekNote, offerLeads, summary };
}
