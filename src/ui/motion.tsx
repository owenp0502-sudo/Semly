import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { tap } from './haptics';

export const NATIVE = Platform.OS !== 'web';
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);

let cached: boolean | null = null;
/** Test helper: forget the cached reduce-motion answer. */
export const __resetMotionCache = () => {
  cached = null;
};

/** True when the person asked their device for less motion. Animations then jump straight to their end. */
export function useReducedMotion(): boolean | null {
  const [reduced, setReduced] = useState<boolean | null>(cached);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((r) => {
        cached = !!r;
        if (live) setReduced(!!r);
      })
      .catch(() => live && setReduced(false));
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (r: boolean) => {
      cached = r;
      setReduced(r);
    });
    return () => {
      live = false;
      sub?.remove?.();
    };
  }, []);
  return reduced;
}

type RiseProps = { delay?: number; distance?: number; children: React.ReactNode; style?: StyleProp<ViewStyle>; testID?: string };

/** Fades and lifts its children into place once, after `delay` ms. */
export function Rise({ delay = 0, distance = 14, children, style, testID }: RiseProps) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(cached ? 1 : 0)).current;
  useEffect(() => {
    if (reduced === null) return;
    if (reduced) {
      v.setValue(1);
      return;
    }
    const a = Animated.timing(v, { toValue: 1, duration: 520, delay, easing: EASE_OUT, useNativeDriver: NATIVE });
    a.start();
    return () => a.stop();
  }, [reduced, delay, v]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
  return (
    <Animated.View testID={testID} style={[style, { opacity: v, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

/** style goes on the part that scales; outerStyle places it in its parent (flex sizing, margins). */
type PressyProps = PressableProps & { haptic?: boolean; scaleTo?: number; style?: StyleProp<ViewStyle>; outerStyle?: StyleProp<ViewStyle> };

/** A Pressable that sinks slightly under the finger and gives a light tap. */
export function Pressy({ haptic = true, scaleTo = 0.97, style, outerStyle, onPressIn, onPressOut, onPress, children, ...rest }: PressyProps) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (value: number) => Animated.spring(s, { toValue: value, useNativeDriver: NATIVE, speed: 40, bounciness: value === 1 ? 6 : 0 }).start();
  return (
    <Pressable
      {...rest}
      style={outerStyle}
      onPressIn={(e) => {
        to(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        to(1);
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic) tap();
        onPress?.(e);
      }}
    >
      {(state) => <Animated.View style={[style, { transform: [{ scale: s }] }]}>{typeof children === 'function' ? children(state) : children}</Animated.View>}
    </Pressable>
  );
}
