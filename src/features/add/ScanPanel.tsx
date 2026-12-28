import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { NATIVE, Rise, useReducedMotion } from '@/ui/motion';
import { Text } from '@/ui/Text';

export const ORGANIZE_STEPS = ['Reading your note', 'Checking each part against your files', 'Building your study guide'];

export const SCAN_STEPS = [
  'Reading every page',
  'Finding dates and deadlines',
  'Working out how you’re graded',
  'Filing it under the right class',
];

const PAGE_W = 112;
const PAGE_H = 146;
const LINES = [0.7, 0.92, 0.84, 0.5, 0.88, 0.76, 0.94, 0.6, 0.82, 0.4];

/** The page being read: the student's own photo when there is one, otherwise a sketch of a page. */
function Page({ preview }: { preview?: string }) {
  return (
    <View style={{ width: PAGE_W, height: PAGE_H, borderRadius: 10, backgroundColor: '#F7F7F5', overflow: 'hidden', padding: 12, gap: 7 }}>
      {preview ? (
        <Image source={{ uri: preview }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} resizeMode="cover" />
      ) : (
        <>
          <View style={{ height: 6, width: '55%', borderRadius: 3, backgroundColor: '#1C1C1B' }} />
          {LINES.map((w, i) => <View key={i} style={{ height: 3, width: `${w * 100}%`, borderRadius: 2, backgroundColor: '#C9C9C6' }} />)}
        </>
      )}
    </View>
  );
}

/** Shown while Semly reads an upload: a scan line sweeps the page and the status lines move on. */
export function ScanPanel({ label, preview, steps = SCAN_STEPS }: { label: string; preview?: string; steps?: string[] }) {
  const reduced = useReducedMotion();
  const sweep = useRef(new Animated.Value(0)).current;
  const [i, setI] = useState(0);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLong(true), 20_000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (reduced !== false) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sweep, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }),
        Animated.timing(sweep, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, sweep]);

  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, steps.length - 1)), 1600);
    return () => clearInterval(t);
  }, [steps.length]);

  const translateY = sweep.interpolate({ inputRange: [0, 1], outputRange: [0, PAGE_H - 4] });
  return (
    <View
      accessible
      accessibilityLabel={`Scanning. ${label}`}
      accessibilityLiveRegion="polite"
      style={{ backgroundColor: colors.ink, borderRadius: 28, padding: 22, flexDirection: 'row', gap: 20, alignItems: 'center' }}
    >
      <View style={{ width: PAGE_W, height: PAGE_H }}>
        <Page preview={preview} />
        {reduced === false ? (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -6, right: -6, top: 0, height: 4, borderRadius: 2, backgroundColor: colors.inkText, shadowColor: '#FFF', shadowOpacity: 0.9, shadowRadius: 10, transform: [{ translateY }] }} />
        ) : null}
      </View>
      <View style={{ flex: 1, gap: 14 }}>
        <Text style={{ color: colors.inkText, fontFamily: font.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.3 }} numberOfLines={3}>{label}</Text>
        <View style={{ gap: 8 }}>
          {steps.slice(0, i + 1).map((s, k) => (
            <Rise key={s} distance={6}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: k === i ? colors.inkText : '#5A5A58' }} />
                <Text style={{ color: k === i ? colors.inkText : colors.inkMuted, fontSize: 13, lineHeight: 17 }}>{s}</Text>
              </View>
            </Rise>
          ))}
        </View>
        {long ? <Text style={{ color: colors.inkMuted, fontSize: 13, lineHeight: 18 }}>Long files can take a minute or two. It keeps going if you leave this page.</Text> : null}
      </View>
    </View>
  );
}

/** Counts up to a real number once. Lands exactly on `to`. */
export function CountUp({ to, style }: { to: number; style?: object }) {
  const reduced = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reduced) return setN(to);
    let frame = 0;
    const frames = 24;
    const t = setInterval(() => {
      frame += 1;
      const p = 1 - (1 - frame / frames) ** 3;
      setN(frame >= frames ? to : Math.round(to * p));
      if (frame >= frames) clearInterval(t);
    }, 36);
    return () => clearInterval(t);
  }, [to, reduced]);
  return <Text numeric style={style}>{String(n)}</Text>;
}
