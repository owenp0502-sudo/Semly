import { useMemo, useRef, useState } from 'react';
import { Modal, PanResponder, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { select } from '@/ui/haptics';
import { Icon, type IconName } from '@/ui/icons';
import { Pressy, Rise } from '@/ui/motion';
import { Text } from '@/ui/Text';
import { hold, HOME, layoutGraph, MAX_ZOOM, zoomAt, type View2D } from './graph';
import { whereLabel, type VaultClass, type VaultFile } from './model';
import { BlankGraph, graphInput, VaultGraph } from './VaultGraph';

type Props = { classes: VaultClass[]; files: VaultFile[]; match?: Set<string> | null; onOpen: (f: VaultFile) => void; onMove: (f: VaultFile) => void };
type Size = { w: number; h: number };

function RoundButton({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#262625', alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1 }}>
      <Icon name={icon} color={colors.inkText} strokeWidth={2} />
    </Pressable>
  );
}

/** Full screen: drag to move, pinch, scroll or use the buttons to zoom, tap a dot to see what it is. */
function FullGraph({ classes, files, match, onOpen, onMove, onClose }: Props & { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState<Size | null>(null);
  const [view, setView] = useState<View2D>(HOME);
  const [picked, setPicked] = useState<VaultFile | null>(null);
  const now = useRef({ view, size });
  now.current = { view, size };
  const start = useRef<{ view: View2D; gap: number }>({ view: HOME, gap: 0 });

  const zoom = (factor: number, at?: { x: number; y: number }) => {
    if (!size) return;
    const mid = { x: size.w / 2, y: size.h / 2 };
    setView((v) => {
      if (at) return zoomAt(v, factor, at, size);
      // The buttons go toward the picked file, or the closest class, so they never land on empty space
      const { nodes } = layoutGraph(graphInput(classes, files), size);
      const on = nodes.map((n) => ({ id: n.id, kind: n.kind, x: n.x * v.k + v.x, y: n.y * v.k + v.y }));
      const far = (n: { x: number; y: number }) => Math.hypot(n.x - mid.x, n.y - mid.y);
      const aim = on.find((n) => n.id === picked?.id) ?? on.filter((n) => n.kind === 'class').sort((a, b) => far(a) - far(b))[0];
      if (!aim || factor < 1) return zoomAt(v, factor, mid, size);
      const z = zoomAt(v, factor, aim, size);
      return hold({ k: z.k, x: z.x + (mid.x - aim.x), y: z.y + (mid.y - aim.y) }, size);
    });
  };

  const pan = useMemo(() => {
    type Touch = { pageX: number; pageY: number };
    const gapOf = (t: Touch[]) => Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
    return PanResponder.create({
      onMoveShouldSetPanResponder: (e, g) => (e.nativeEvent.touches?.length ?? 0) > 1 || Math.abs(g.dx) + Math.abs(g.dy) > 5,
      onPanResponderGrant: () => {
        start.current = { view: now.current.view, gap: 0 };
      },
      onPanResponderMove: (e, g) => {
        const s = now.current.size;
        if (!s) return;
        const t = (e.nativeEvent.touches ?? []) as unknown as Touch[];
        if (t.length > 1) {
          const gap = gapOf(t);
          if (!start.current.gap) start.current = { view: now.current.view, gap };
          setView(zoomAt(start.current.view, gap / start.current.gap, { x: s.w / 2, y: s.h / 2 }, s));
        } else if (!start.current.gap) {
          const v = start.current.view;
          setView(hold({ k: v.k, x: v.x + g.dx, y: v.y + g.dy }, s));
        }
      },
    });
  }, []);

  const wheel = Platform.OS === 'web' ? { onWheel: (e: { deltaY: number; nativeEvent: { offsetX: number; offsetY: number } }) => zoom(Math.exp(-e.deltaY * 0.0016), { x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY }) } : {};
  const where = picked ? whereLabel(picked, classes) : '';

  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.ink, paddingTop: insets.top }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14 }}>
          <Text accessibilityRole="header" style={{ color: colors.inkText, fontFamily: font.bold, fontSize: 22, letterSpacing: -0.7 }}>Your vault</Text>
          <RoundButton icon="close" label="Close graph" onPress={onClose} />
        </View>
        <View
          {...pan.panHandlers}
          {...(wheel as object)}
          onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
          style={[{ flex: 1, overflow: 'hidden' }, Platform.OS === 'web' ? ({ touchAction: 'none', cursor: 'grab', userSelect: 'none' } as object) : null]}
        >
          {size ? (
            <VaultGraph
              classes={classes} files={files} w={size.w} h={size.h} view={view} picked={picked?.id} match={match}
              onFile={(f) => { select(); setPicked(f); }}
              onHub={(p) => { select(); setView(hold({ k: 2.4, x: size.w / 2 - p.x * 2.4, y: size.h / 2 - p.y * 2.4 }, size)); }}
            />
          ) : null}
        </View>
        <View style={{ padding: 16, paddingBottom: 16 + insets.bottom, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          {picked ? (
            <Rise key={picked.id} distance={8}>
              <View style={{ backgroundColor: '#1E1E1D', borderRadius: 24, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text numberOfLines={2} style={{ color: colors.inkText, fontFamily: font.semibold, fontSize: 16, lineHeight: 21 }}>{picked.title}</Text>
                  <Text numberOfLines={1} style={{ color: colors.inkMuted, fontSize: 13 }}>{where}</Text>
                </View>
                <RoundButton icon="move" label={`Move ${picked.title}`} onPress={() => { onClose(); onMove(picked); }} />
                <Button label="Open" variant="inverse" onPress={() => { onClose(); onOpen(picked); }} style={{ minHeight: 44 }} />
              </View>
            </Rise>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ flex: 1, color: colors.inkMuted, fontSize: 13, lineHeight: 18 }}>{files.length ? 'Tap a dot to see the file, or a class to go in.' : 'Files you add show up as dots around their class.'}</Text>
            <RoundButton icon="minus" label="Zoom out" onPress={() => zoom(1 / 1.6)} disabled={view.k <= 1} />
            <RoundButton icon="plus" label="Zoom in" onPress={() => zoom(1.6)} disabled={view.k >= MAX_ZOOM} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** The small graph that always sits at the top of the Vault. Tap it to go in. */
export function GraphCard(props: Props) {
  const { classes, files, match } = props;
  const [w, setW] = useState(0);
  const [open, setOpen] = useState(false);
  const blank = !classes.length && !files.length;
  const h = w > 700 ? 230 : 190;
  const card = { backgroundColor: colors.ink, borderRadius: 30, overflow: 'hidden', height: h } as const;

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {blank ? (
        <View accessible accessibilityLabel="Your vault graph, empty for now" style={card}>{w ? <BlankGraph w={w} h={h} /> : null}</View>
      ) : (
        <Pressy scaleTo={0.985} accessibilityRole="button" accessibilityLabel="Open the graph" onPress={() => setOpen(true)} style={card}>
          <View pointerEvents="none">{w ? <VaultGraph classes={classes} files={files} w={w} h={h} match={match} /> : null}</View>
          <View pointerEvents="none" style={{ position: 'absolute', right: 12, top: 12, width: 36, height: 36, borderRadius: 18, backgroundColor: '#262625', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="expand" size={16} color={colors.inkText} strokeWidth={2} />
          </View>
        </Pressy>
      )}
      {open ? <FullGraph {...props} onClose={() => setOpen(false)} /> : null}
    </View>
  );
}
