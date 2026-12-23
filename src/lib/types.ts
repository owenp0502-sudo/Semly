export type WorkHours = 'none' | 'lt10' | '10to20' | '20plus';
export type ReminderLead = 'day' | 'few_days' | 'week';
export type PaidPlan = 'plus' | 'pro';
export type Plan = 'free' | PaidPlan;

/** Mirrors public.profiles (supabase/migrations/0001_init.sql). */
export type Profile = {
  id: string;
  name: string | null;
  school: string | null;
  year: string | null;
  major: string | null;
  goals: string[];
  struggles: string[];
  work_hours: WorkHours | null;
  reminder_lead: ReminderLead;
  notify_email: boolean;
  notify_push: boolean;
  onboarded_at: string | null;
  timezone: string | null;
  plan: Plan;
  /** The paid plan they picked while checkout was closed. */
  plan_interest?: PaidPlan | null;
  stripe_customer_id: string | null;
  calendar_token: string;
  auto_organize?: boolean;
  created_at: string;
};

/** Columns a signed-in user may update (column grants in the migration). */
export type ProfileUpdate = Partial<
  Pick<
    Profile,
    | 'name' | 'school' | 'year' | 'major' | 'goals' | 'struggles' | 'work_hours'
    | 'reminder_lead' | 'notify_email' | 'notify_push' | 'onboarded_at' | 'timezone' | 'auto_organize' | 'plan_interest'
  >
>;
