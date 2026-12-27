import { Pressable, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { AppMenu } from './AppMenu';
import { Icon } from './icons';
import { TABS, type TabName } from './tabs';
import { Text } from './Text';

export function Sidebar({ active, onPress, onAdd }: { active: TabName | null; onPress: (name: TabName) => void; onAdd: () => void }) {
  return (
    <View style={{ width: 248, paddingVertical: 28, paddingHorizontal: 20, gap: 28 }}>
      <View style={{ paddingHorizontal: 4 }}><AppMenu /></View>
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
    </View>
  );
}
