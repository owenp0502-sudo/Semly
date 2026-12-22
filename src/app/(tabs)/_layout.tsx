import { router, Slot, usePathname } from 'expo-router';
import { View } from 'react-native';
import { colors } from '@/theme/tokens';
import { Sidebar } from '@/ui/Sidebar';
import { TabBar } from '@/ui/TabBar';
import { tabForPath, TABS, type TabName } from '@/ui/tabs';
import { useLayout } from '@/ui/useLayout';

export default function TabsLayout() {
  const { wide } = useLayout();
  const active = tabForPath(usePathname());
  const go = (name: TabName) => router.navigate(TABS.find((t) => t.name === name)!.href as never);

  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', backgroundColor: colors.paper }}>
      {wide ? <Sidebar active={active} onPress={go} onAdd={() => router.push('/add')} /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Slot />
      </View>
      {wide ? null : <TabBar active={active} onPress={go} />}
    </View>
  );
}
