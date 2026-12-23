import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/features/auth/AuthProvider';
import { initialState } from '@/features/onboarding/state';
import { loadDraft, saveDraft } from '@/features/onboarding/storage';
import { CompareTable, PlanCards } from '@/features/plans/PlanCards';
import { CHECKOUT_OPEN } from '@/features/plans/plans';
import { supabase } from '@/lib/supabase';
import type { PaidPlan } from '@/lib/types';
import { colors } from '@/theme/tokens';
import { BackLink } from '@/ui/BackLink';
import { success } from '@/ui/haptics';
import { Rise } from '@/ui/motion';
import { useSnack } from '@/ui/Snack';
import { Text } from '@/ui/Text';
import { useLayout } from '@/ui/useLayout';

/** The three plans. Until checkout opens, choosing one saves the pick and charges nothing. */
export default function Plans() {
  const insets = useSafeAreaInsets();
  const { wide } = useLayout();
  const { userId, profile, refreshProfile } = useAuth();
  const snack = useSnack();
  const [local, setLocal] = useState<PaidPlan | null | undefined>(undefined);
  const picked = local === undefined ? profile?.plan_interest ?? null : local;

  async function pick(p: PaidPlan | null) {
    if (!userId) {
      // Not signed up yet: keep the pick with the survey, which is saved when they sign in
      const d = (await loadDraft()) ?? initialState;
      await saveDraft({ ...d, answers: { ...d.answers, plan: p ?? undefined } });
      return router.push('/onboarding');
    }
    setLocal(p);
    const { error } = await supabase.from('profiles').update({ plan_interest: p }).eq('id', userId);
    if (error) {
      setLocal(undefined);
      return snack('That didn’t save. Try again.');
    }
    if (p) success();
    refreshProfile();
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={{ paddingTop: 16 + insets.top, paddingBottom: 40 + insets.bottom, paddingHorizontal: 16, gap: 24, width: '100%', maxWidth: wide ? 1080 : 560, alignSelf: 'center' }}>
      <BackLink fallback={userId ? '/settings' : '/onboarding'} />
      <Rise>
        <View style={{ gap: 10, paddingHorizontal: 4, alignItems: wide ? 'center' : 'flex-start' }}>
          <Text variant="display" accessibilityRole="header" style={{ fontSize: wide ? 52 : 36, lineHeight: wide ? 54 : 38, letterSpacing: wide ? -2.2 : -1.4, textAlign: wide ? 'center' : 'left' }}>Pick how much help you want.</Text>
          {CHECKOUT_OPEN ? null : <Text variant="sub" style={{ fontSize: 15, lineHeight: 21, textAlign: wide ? 'center' : 'left' }}>Plus and Pro aren’t open yet. Choose one to save your pick. You won’t be charged.</Text>}
        </View>
      </Rise>
      <PlanCards current={userId ? profile?.plan ?? 'free' : null} picked={picked} onPick={pick} onFree={userId ? undefined : () => router.replace('/onboarding')} />
      <CompareTable />
    </ScrollView>
  );
}
