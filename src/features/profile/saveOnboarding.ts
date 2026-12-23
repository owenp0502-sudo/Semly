import { clearDraft, loadDraft } from '@/features/onboarding/storage';
import type { Answers } from '@/features/onboarding/state';
import { tailor, type Tailored } from '@/features/onboarding/tailor';
import { supabase } from '@/lib/supabase';
import type { ProfileUpdate } from '@/lib/types';

export function toProfileUpdate(a: Answers, t: Tailored, tz: string): ProfileUpdate {
  return {
    name: a.name?.trim() || null,
    school: a.school?.trim() || null,
    year: a.year ?? null,
    major: a.major?.trim() || null,
    goals: a.goals,
    struggles: a.struggles,
    work_hours: a.workHours ?? null,
    reminder_lead: t.reminderLead,
    notify_push: !!a.wantsPush,
    onboarded_at: new Date().toISOString(),
    timezone: tz,
    ...(a.plan ? { plan_interest: a.plan } : {}),
  };
}

function timezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
}

/** Saves the on-device survey draft to the signed-in user's profile. Keeps the draft unless the save succeeds. */
export async function saveOnboarding(userId: string): Promise<'saved' | 'nothing_to_save' | 'failed'> {
  const draft = await loadDraft();
  if (!draft) return 'nothing_to_save';
  try {
    const payload = toProfileUpdate(draft.answers, tailor(draft.answers), timezone());
    const { error } = await supabase.from('profiles').update(payload).eq('id', userId);
    if (error) return 'failed';
    await clearDraft();
    return 'saved';
  } catch {
    return 'failed';
  }
}
