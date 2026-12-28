import { router, usePathname } from 'expo-router';
import { View } from 'react-native';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors } from '@/theme/tokens';
import { Sidebar } from './Sidebar';
import { useLayout } from './useLayout';

const OUTSIDE = ['/sign-in', '/onboarding'];

/** On a computer the sidebar stays put on every page, so a class, a file or Sem never feels like leaving the app. */
export function Shell({ children }: { children: React.ReactNode }) {
  const { wide } = useLayout();
  const path = usePathname();
  const { userId, profile } = useAuth();
  const shown = wide && !!userId && !!profile?.onboarded_at && !OUTSIDE.some((p) => path.startsWith(p));
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.paper }}>
      {shown ? <Sidebar path={path} onGo={(href) => router.navigate(href as never)} /> : null}
      <View key="page" style={{ flex: 1, minWidth: 0 }}>{children}</View>
    </View>
  );
}
