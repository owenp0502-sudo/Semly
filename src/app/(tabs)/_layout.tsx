import { router, Slot, usePathname } from 'expo-router';
import { View } from 'react-native';
import { colors } from '@/theme/tokens';
import { TabBar } from '@/ui/TabBar';
import { tabForPath, TABS } from '@/ui/tabs';
import { useLayout } from '@/ui/useLayout';

/** The four main pages. Phones get the bar at the bottom; computers have the sidebar in Shell. */
export default function TabsLayout() {
  const { wide } = useLayout();
  const active = tabForPath(usePathname());
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Slot />
      </View>
      {wide ? null : <TabBar active={active} onPress={(name) => router.navigate(TABS.find((t) => t.name === name)!.href as never)} />}
    </View>
  );
}
