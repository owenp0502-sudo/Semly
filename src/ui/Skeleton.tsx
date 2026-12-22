import { useEffect, useRef } from 'react';
import { Animated, View, type DimensionValue } from 'react-native';
import { colors } from '@/theme/tokens';
import { NATIVE, useReducedMotion } from './motion';

/** A quiet block that holds a card's place while it loads. */
export function Skeleton({ height, width = '100%', radius = 22 }: { height: number; width?: DimensionValue; radius?: number }) {
  const reduced = useReducedMotion();
  const o = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced !== false) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 0.45, duration: 700, useNativeDriver: NATIVE }),
        Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, o]);
  return <Animated.View style={{ height, width, borderRadius: radius, backgroundColor: colors.line, opacity: o }} />;
}

/** The usual page shape: one hero, then a list. */
export function PageSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading" style={{ gap: 14 }}>
      <Skeleton height={220} radius={30} />
      <Skeleton height={20} width="40%" radius={10} />
      <Skeleton height={72} />
      <Skeleton height={72} />
      <Skeleton height={72} />
    </View>
  );
}
