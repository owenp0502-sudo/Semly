import { Pressable, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { Icon } from './icons';
import { TABS, type TabName } from './tabs';
import { Text } from './Text';

export function Sidebar({ active, onPress, onAdd, onSettings }: { active: TabName; onPress: (name: TabName) => void; onAdd: () => void; onSettings: () => void }) {
  return (
    <View style={{ width: 248, paddingVertical: 28, paddingHorizontal: 20, gap: 28 }}>
      <Text style={{ fontFamily: font.bold, fontSize: 24, letterSpacing: -1, paddingHorizontal: 14 }}>Semly</Text>
      <View accessibilityRole="tablist" style={{ gap: 4 }}>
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
                minHeight: 44, paddingHorizontal: 14, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 12,
                backgroundColor: on ? colors.ink : 'transparent',
              }}
            >
              <Icon name={t.icon} size={19} color={on ? colors.inkText : colors.ink} />
              <Text style={{ fontFamily: on ? font.semibold : font.medium, fontSize: 15, color: on ? colors.inkText : colors.ink }}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add to Semly"
        onPress={onAdd}
        style={{ minHeight: 46, borderRadius: 23, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#9C9C99', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}
      >
        <Icon name="plus" size={16} strokeWidth={2.2} />
        <Text variant="label" style={{ fontSize: 14 }}>Add</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={onSettings}
        style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name="settings" size={19} color={colors.ash} />
        <Text style={{ fontFamily: font.medium, fontSize: 15, color: colors.ash }}>Settings</Text>
      </Pressable>
    </View>
  );
}
