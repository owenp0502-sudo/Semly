import { Pressable, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { Icon } from './icons';
import { TABS, type TabName } from './tabs';
import { Text } from './Text';

export function TabBar({ active, onPress }: { active: TabName; onPress: (name: TabName) => void }) {
  return (
    <View
      accessibilityRole="tablist"
      style={{
        position: 'absolute', left: 12, right: 12, bottom: 22, height: 64, padding: 6, gap: 4,
        flexDirection: 'row', backgroundColor: colors.ink, borderRadius: 32,
      }}
    >
      {TABS.map((t) => {
        const on = t.name === active;
        return (
          <Pressable
            key={t.name}
            accessibilityRole="tab"
            accessibilityLabel={t.label}
            accessibilityState={{ selected: on }}
            onPress={() => onPress(t.name)}
            style={{
              flexGrow: on ? 1 : 0, flexBasis: on ? 0 : 52, flexDirection: 'row', gap: 6,
              alignItems: 'center', justifyContent: 'center', borderRadius: 26,
              backgroundColor: on ? colors.surface : 'transparent',
            }}
          >
            <Icon name={t.icon} size={on ? 18 : 20} color={on ? colors.ink : colors.inkMuted} />
            {on ? <Text style={{ fontFamily: font.semibold, fontSize: 13 }}>{t.label}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
