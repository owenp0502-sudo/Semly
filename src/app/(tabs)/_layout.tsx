import { router, Slot, usePathname } from 'expo-router';
import { View } from 'react-native';
import { Sidebar } from '@/ui/Sidebar';
import { TabBar } from '@/ui/TabBar';
import { tabForPath, TABS, type TabName } from '@/ui/tabs';
import { useLayout } from '@/ui/useLayout';
import { colors } from '@/theme/tokens';

export default function TabsLayout() {
  const { wide } = useLayout();
  const active = tabForPath(usePathname());
  const go = (name: TabName) => router.navigate(TABS.find((t) => t.name === name)!.href as never);

  if (wide) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.paper }}>
        <Sidebar active={active} onPress={go} onAdd={() => router.push('/add')} onSettings={() => router.push('/settings')} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Slot />
        </View>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Slot />
      <TabBar active={active} onPress={go} />
    </View>
  );
}
