import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Text as SvgText } from 'react-native-svg';
import { colors, font } from '@/theme/tokens';
import { Text } from '@/ui/Text';
import { layoutGraph } from './graph';
import type { VaultClass, VaultFile } from './model';

type Props = { classes: VaultClass[]; files: VaultFile[]; onOpen: (f: VaultFile) => void; onOpenClass?: (id: string) => void };

/** The vault as a picture: class hubs with their files around them, faint lines between files that share a topic. */
export function VaultGraph({ classes, files, onOpen }: Props) {
  const [w, setW] = useState(0);
  const h = Math.max(380, Math.min(620, w * 0.8));
  const g = useMemo(
    () => layoutGraph({ classes: classes.map((c) => ({ id: c.id, label: c.code ?? c.name })), files: files.map((f) => ({ id: f.id, classId: f.class_id, topics: f.topics })) }, { w: w || 1, h }),
    [classes, files, w, h],
  );
  const byId = new Map(g.nodes.map((n) => [n.id, n]));
  const fileById = new Map(files.map((f) => [f.id, f]));

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ backgroundColor: colors.surface, borderRadius: 22, overflow: 'hidden' }}>
      {w > 0 ? (
        <Svg width={w} height={h} accessibilityLabel={`Graph of ${files.length} files across ${classes.length} classes`}>
          {g.links.map((l) => {
            const a = byId.get(l.a)!;
            const b = byId.get(l.b)!;
            return <Line key={`${l.a}-${l.b}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={l.kind === 'topic' ? colors.mist : '#E6E6E3'} strokeWidth={l.kind === 'topic' ? 1 : 1.2} strokeDasharray={l.kind === 'topic' ? '3 3' : undefined} />;
          })}
          {g.nodes.map((n) => {
            if (n.kind === 'class')
              return (
                <G key={n.id}>
                  <Circle cx={n.x} cy={n.y} r={n.r} fill={n.id === 'unsorted' ? colors.surface : colors.ink} stroke={colors.ink} strokeWidth={n.id === 'unsorted' ? 1.5 : 0} strokeDasharray={n.id === 'unsorted' ? '3 2' : undefined} />
                </G>
              );
            if (n.kind === 'more')
              return (
                <G key={n.id}>
                  <Circle cx={n.x} cy={n.y} r={n.r} fill={colors.chip} stroke={colors.mist} />
                  <SvgText x={n.x} y={n.y + 4} fontSize={10} fill={colors.ash} textAnchor="middle">+{n.count}</SvgText>
                </G>
              );
            const f = fileById.get(n.id);
            return (
              <G key={n.id} onPress={() => f && onOpen(f)}>
                <Circle cx={n.x} cy={n.y} r={10} fill="transparent" />
                <Circle cx={n.x} cy={n.y} r={n.r} fill={f?.status === 'failed' ? colors.mist : '#3F3F3E'} />
              </G>
            );
          })}
          {g.nodes.filter((n) => n.kind === 'class').map((n) => (
            <G key={`${n.id}:label`}>
              <SvgText x={n.x} y={n.y - n.r - 8} fontSize={12} fontFamily={font.bold} fill={colors.surface} stroke={colors.surface} strokeWidth={5} strokeLinejoin="round" textAnchor="middle">{n.label}</SvgText>
              <SvgText x={n.x} y={n.y - n.r - 8} fontSize={12} fontFamily={font.bold} fill={colors.ink} textAnchor="middle">{n.label}</SvgText>
            </G>
          ))}
        </Svg>
      ) : null}
      {files.length === 0 ? <Text variant="sub" style={{ position: 'absolute', top: 16, left: 16 }}>Files you add show up here as dots around their class.</Text> : null}
    </View>
  );
}
