import { useMemo } from 'react';
import Svg, { Circle, G, Line, Text as SvgText } from 'react-native-svg';
import { font } from '@/theme/tokens';
import { HOME, layoutGraph, type View2D } from './graph';
import type { VaultClass, VaultFile } from './model';

// The graph lives on black
const C = { hub: '#FFFFFF', dot: '#A6A6A3', dim: '#4A4A48', link: '#333332', topic: '#5C5C5A', halo: '#000000' };

type Props = {
  classes: VaultClass[];
  files: VaultFile[];
  w: number;
  h: number;
  view?: View2D;
  picked?: string | null;
  /** File ids to keep bright while searching; the rest dim. */
  match?: Set<string> | null;
  onFile?: (f: VaultFile) => void;
  onHub?: (at: { x: number; y: number }) => void;
};

const short = (s: string) => (s.length > 22 ? `${s.slice(0, 21)}…` : s);

export const graphInput = (classes: VaultClass[], files: VaultFile[]) => ({
  classes: classes.map((c) => ({ id: c.id, label: c.code ?? c.name })),
  files: files.map((f) => ({ id: f.id, classId: f.class_id, topics: f.topics })),
});

/** The vault as a picture: class hubs with their files around them, dashed lines between files that share a topic. */
export function VaultGraph({ classes, files, w, h, view = HOME, picked, match, onFile, onHub }: Props) {
  const g = useMemo(
    () => layoutGraph(graphInput(classes, files), { w, h }),
    [classes, files, w, h],
  );
  // Circles grow slower than the space between them, so zooming in opens things up
  const nodes = g.nodes.map((n) => ({ ...n, r: n.r * Math.pow(view.k, -0.6) }));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const fileById = new Map(files.map((f) => [f.id, f]));
  const { k } = view;
  const s = 1 / k; // text and lines keep their size while the picture grows
  const titles = k >= 1.8;
  const label = Math.min(12, Math.max(10, h / 26)) * s;

  return (
    <Svg width={w} height={h} accessibilityLabel={`Graph of ${files.length} ${files.length === 1 ? 'file' : 'files'} across ${classes.length} ${classes.length === 1 ? 'class' : 'classes'}`}>
      <G transform={`translate(${view.x} ${view.y}) scale(${k})`}>
        {g.links.map((l) => {
          const a = byId.get(l.a)!;
          const b = byId.get(l.b)!;
          const topic = l.kind === 'topic';
          return <Line key={`${l.a}-${l.b}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={topic ? C.topic : C.link} strokeWidth={(topic ? 1 : 1.2) * s} strokeDasharray={topic ? `${3 * s} ${3 * s}` : undefined} />;
        })}
        {nodes.map((n) => {
          if (n.kind === 'class') {
            const loose = n.id === 'unsorted';
            return <Circle key={n.id} cx={n.x} cy={n.y} r={n.r} fill={loose ? C.halo : C.hub} stroke={C.hub} strokeWidth={loose ? 1.5 * s : 0} strokeDasharray={loose ? `${3 * s} ${2 * s}` : undefined} onPress={onHub ? () => onHub({ x: n.x, y: n.y }) : undefined} />;
          }
          if (n.kind === 'more')
            return (
              <G key={n.id}>
                <Circle cx={n.x} cy={n.y} r={n.r} fill={C.halo} stroke={C.topic} strokeWidth={s} />
                <SvgText x={n.x} y={n.y + 3 * s} fontSize={9 * s} fill={C.dot} textAnchor="middle">+{n.count}</SvgText>
              </G>
            );
          const f = fileById.get(n.id);
          const on = picked === n.id;
          const dim = (match && !match.has(n.id)) || f?.status === 'failed';
          return (
            <G key={n.id} onPress={onFile && f ? () => onFile(f) : undefined}>
              {onFile ? <Circle cx={n.x} cy={n.y} r={Math.max(n.r + 2, 16 * s)} fill="transparent" /> : null}
              {on ? <Circle cx={n.x} cy={n.y} r={n.r + 4 * s} fill="none" stroke={C.hub} strokeWidth={1.5 * s} /> : null}
              <Circle cx={n.x} cy={n.y} r={n.r} fill={on || (match && !dim) ? C.hub : dim ? C.dim : C.dot} />
              {titles && f ? <SvgText x={n.x} y={n.y + n.r + 12 * s} fontSize={10 * s} fontFamily={font.medium} fill={dim ? C.topic : C.dot} textAnchor="middle">{short(f.title)}</SvgText> : null}
            </G>
          );
        })}
        {nodes.filter((n) => n.kind === 'class').map((n) => (
          <G key={`${n.id}:label`}>
            {[true, false].map((halo) => (
              <SvgText key={String(halo)} x={n.x} y={n.y - n.r - 6 * s} fontSize={label} fontFamily={font.bold} fill={halo ? C.halo : C.hub} stroke={halo ? C.halo : undefined} strokeWidth={halo ? 5 * s : 0} strokeLinejoin="round" textAnchor="middle">{n.label}</SvgText>
            ))}
          </G>
        ))}
      </G>
    </Svg>
  );
}

// Where the blank graph's hubs and dots sit, as parts of the frame. Shape only: no names, no counts.
const HUBS = [{ x: 0.24, y: 0.42 }, { x: 0.55, y: 0.6 }, { x: 0.8, y: 0.36 }];

/** The graph before anything is in it: outlines where classes and files will go. */
export function BlankGraph({ w, h }: { w: number; h: number }) {
  const u = Math.min(1.2, h / 180);
  return (
    <Svg width={w} height={h} accessible={false}>
      {HUBS.map((p, i) => {
        const cx = p.x * w;
        const cy = p.y * h;
        return Array.from({ length: 6 }, (_, k) => {
          const a = (k / 6) * 2 * Math.PI + i;
          const r = (30 + (k % 2) * 12) * u;
          const x = cx + r * Math.cos(a);
          const y = cy + r * Math.sin(a);
          return (
            <G key={`${i}-${k}`}>
              <Line x1={cx} y1={cy} x2={x} y2={y} stroke={C.link} strokeWidth={1} />
              <Circle cx={x} cy={y} r={3.5 * u} fill={C.halo} stroke={C.topic} strokeWidth={1.2} />
            </G>
          );
        });
      })}
      {HUBS.map((p, i) => <Circle key={i} cx={p.x * w} cy={p.y * h} r={12 * u} fill={C.halo} stroke="#8C8C89" strokeWidth={1.5} strokeDasharray="4 3" />)}
    </Svg>
  );
}
