import { router } from 'expo-router';
import { OnboardingFlow } from '@/features/onboarding/OnboardingFlow';
import { OnboardingProvider } from '@/features/onboarding/OnboardingProvider';

export default function Onboarding() {
  return (
    <OnboardingProvider>
      <OnboardingFlow
        onGetPro={() => router.push('/upgrade')}
        onStartFree={() => router.push({ pathname: '/sign-in', params: { next: '/add' } })}
        onSignIn={() => router.push('/sign-in')}
      />
    </OnboardingProvider>
  );
}
