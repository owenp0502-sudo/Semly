import { useContext, useEffect, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { colors, font } from '@/theme/tokens';
import { select } from './haptics';
import { Icon } from './icons';
import { EASE_OUT, useReducedMotion } from './motion';
import { TABS, type TabName } from './tabs';
import { Text } from './Text';

/** Height of the bar, and its gap from the bottom edge (or the iPhone home bar). */
export const TAB_BAR = { height: 66, gap: 14 } as const;
const PAD = 6;

/** Equal buttons that never move. Only the white highlight does. */
export function TabBar({ active, onPress }: { active: TabName | null; onPress: (name: TabName) => void }) {
  const found = TABS.findIndex((t) => t.name === active);
  const index = Math.max(0, found);
  const at = useRef(new Animated.Value(index)).current;
  const reduced = useReducedMotion();
  const inset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;

  useEffect(() => {
    if (reduced) at.setValue(index);
    else Animated.timing(at, { toValue: index, duration: 320, easing: EASE_OUT, useNativeDriver: false }).start();
  }, [index, reduced, at]);

  // Placed by share of the bar, not by measuring, so it can't land in the wrong spot
  const share = 100 / TABS.length;
  const left = at.interpolate({ inputRange: [0, TABS.length - 1], outputRange: ['0%', `${share * (TABS.length - 1)}%`] });

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: Math.max(TAB_BAR.gap, inset), alignItems: 'center' }}>
      <View
        accessibilityRole="tablist"
        style={{
          width: '100%', maxWidth: 480, height: TAB_BAR.height, padding: PAD, backgroundColor: colors.ink, borderRadius: 28,
          shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 12,
        }}
      >
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {found < 0 ? null : <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left, width: `${share}%`, borderRadius: 22, backgroundColor: colors.surface }} />}
          {TABS.map((t) => {
            const on = t.name === active;
            return (
              <Pressable
                key={t.name}
                accessibilityRole="tab"
                accessibilityLabel={t.label}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  if (!on) select();
                  onPress(t.name);
                }}
                style={{ flex: 1, minWidth: 0, gap: 3, alignItems: 'center', justifyContent: 'center', borderRadius: 22 }}
              >
                <Icon name={t.icon} size={20} color={on ? colors.ink : colors.inkMuted} />
                <Text numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontFamily: font.semibold, fontSize: 11, lineHeight: 13, color: on ? colors.ink : colors.inkMuted }}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
