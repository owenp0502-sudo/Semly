import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { select } from './haptics';
import { Icon } from './icons';
import { EASE_OUT, useReducedMotion } from './motion';
import { TABS, type TabName } from './tabs';
import { Text } from './Text';

type Frame = { x: number; width: number };

export function TabBar({ active, onPress }: { active: TabName; onPress: (name: TabName) => void }) {
  const [frame, setFrame] = useState<Frame | null>(null);
  const x = useRef(new Animated.Value(0)).current;
  const w = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  const reduced = useReducedMotion();

  // The white highlight glides to the active tab instead of jumping
  useEffect(() => {
    if (!frame) return;
    if (!placed.current || reduced) {
      x.setValue(frame.x);
      w.setValue(frame.width);
      placed.current = true;
      return;
    }
    Animated.parallel([
      Animated.timing(x, { toValue: frame.x, duration: 380, easing: EASE_OUT, useNativeDriver: false }),
      Animated.timing(w, { toValue: frame.width, duration: 380, easing: EASE_OUT, useNativeDriver: false }),
    ]).start();
  }, [frame, reduced, x, w]);

  return (
    <View
      accessibilityRole="tablist"
      style={{
        position: 'absolute', left: 12, right: 12, bottom: 22, height: 64, padding: 6, gap: 4,
        flexDirection: 'row', backgroundColor: colors.ink, borderRadius: 32,
        shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 12,
      }}
    >
      {frame ? (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 6, bottom: 6, left: x, width: w, borderRadius: 26, backgroundColor: colors.surface }} />
      ) : null}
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
            onLayout={on ? (e) => setFrame({ x: e.nativeEvent.layout.x, width: e.nativeEvent.layout.width }) : undefined}
            style={{
              flexGrow: on ? 1 : 0, flexBasis: on ? 0 : 52, flexDirection: 'row', gap: 6,
              alignItems: 'center', justifyContent: 'center', borderRadius: 26,
              backgroundColor: on && !frame ? colors.surface : 'transparent',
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
