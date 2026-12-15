import type { ReminderLead, WorkHours } from '@/lib/types';

export type StepId = 'name' | 'school' | 'yearMajor' | 'goals' | 'struggles' | 'work' | 'reminders';
export type StepKind = 'text' | 'search' | 'pair' | 'multi' | 'single' | 'reminders';
export type Option = { value: string; label: string };

export type Step = { id: StepId; title: string; hint?: string; kind: StepKind; options?: Option[] };

export const GOALS: Option[] = [
  { value: 'gpa', label: 'Raise my GPA' },
  { value: 'deadlines', label: 'Stop missing deadlines' },
  { value: 'exams', label: 'Do better on exams' },
  { value: 'scholarship', label: 'Keep a scholarship or GPA requirement' },
  { value: 'stress', label: 'Less stress' },
  { value: 'gradschool', label: 'Get into grad, law or med school' },
];

export const STRUGGLES: Option[] = [
  { value: 'tracking', label: 'Keeping track of due dates' },
  { value: 'studying', label: 'Studying effectively' },
  { value: 'starting', label: 'Starting assignments' },
  { value: 'job', label: 'Balancing school with a job' },
  { value: 'understanding', label: 'Understanding the material' },
];

export const WORK: { value: WorkHours; label: string }[] = [
  { value: 'none', label: 'I don’t work' },
  { value: 'lt10', label: 'Under 10 hours' },
  { value: '10to20', label: '10 to 20 hours' },
  { value: '20plus', label: '20+ hours' },
];

export const REMINDER_LEADS: { value: ReminderLead; label: string }[] = [
  { value: 'day', label: 'The day before' },
  { value: 'few_days', label: 'A few days before' },
  { value: 'week', label: 'A week before' },
];

export const YEARS: Option[] = ['Freshman', 'Sophomore', 'Junior', 'Senior', 'Grad student'].map((y) => ({ value: y, label: y }));

export const STEPS: Step[] = [
  { id: 'name', title: 'What should we call you?', kind: 'text' },
  { id: 'school', title: 'Where do you go to school?', kind: 'search' },
  { id: 'yearMajor', title: 'What year are you, and what’s your major?', kind: 'pair', options: YEARS },
  { id: 'goals', title: 'What do you want this semester?', hint: 'Pick as many as you like.', kind: 'multi', options: GOALS },
  { id: 'struggles', title: 'What gets in the way?', hint: 'Pick as many as you like.', kind: 'multi', options: STRUGGLES },
  { id: 'work', title: 'How many hours a week do you work?', hint: 'We’ll plan heavy weeks around it.', kind: 'single', options: WORK },
  { id: 'reminders', title: 'When should we remind you?', kind: 'reminders', options: REMINDER_LEADS },
];
