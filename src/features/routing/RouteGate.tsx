import { router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { loadDraft } from '@/features/onboarding/storage';
import { saveOnboarding } from '@/features/profile/saveOnboarding';
import { decideRoute } from './gate';

/** Sends visitors to the survey, sign-in or the app, and saves a finished survey once they have an account. */
export function RouteGate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { userId, profile, loading, refreshProfile } = useAuth();
  const [draft, setDraft] = useState<{ has: boolean; done: boolean } | null>(null);

  useEffect(() => {
    loadDraft().then((d) => setDraft({ has: !!d, done: !!d?.done }));
  }, [path, userId]);

  const onboarded = !!profile?.onboarded_at;

  useEffect(() => {
    if (!userId || onboarded || !draft?.has) return;
    saveOnboarding(userId).then(async (r) => {
      if (r === 'saved') {
        await refreshProfile();
        setDraft({ has: false, done: false });
      }
    });
  }, [userId, onboarded, draft?.has, refreshProfile]);

  const ready = !loading && draft !== null;
  const target = ready
    ? decideRoute({ hasDraft: draft!.has, draftDone: draft!.done, signedIn: !!userId, onboarded, path })
    : null;

  useEffect(() => {
    if (target && target !== path) router.replace(target as never);
  }, [target, path]);

  if (!ready || (target && target !== path)) return null;
  return <>{children}</>;
}
