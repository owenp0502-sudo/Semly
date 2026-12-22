export type GraphNode = { id: string; kind: 'class' | 'file' | 'more'; x: number; y: number; r: number; label?: string; count?: number };
export type GraphLink = { a: string; b: string; kind: 'class' | 'topic' };
export type GraphInput = { classes: { id: string; label: string }[]; files: { id: string; classId: string | null; topics: string[] }[] };

const MAX_PER_HUB = 60;
const MAX_TOPIC_LINKS = 3;
const GOLDEN = 2.399963229728653;

/** Deterministic layout: class hubs on a ring, each hub's files on a sunflower spiral around it. */
export function layoutGraph(input: GraphInput, size: { w: number; h: number }): { nodes: GraphNode[]; links: GraphLink[] } {
  const hubs = [...input.classes];
  if (input.files.some((f) => !f.classId || !hubs.find((h) => h.id === f.classId))) hubs.push({ id: 'unsorted', label: 'Unsorted' });
  if (!hubs.length || (!input.files.length && !input.classes.length)) return { nodes: [], links: [] };

  const cx = size.w / 2;
  const cy = size.h / 2;
  const short = Math.min(size.w, size.h);
  const u = Math.min(1, Math.max(0.5, short / 420)); // everything shrinks together in the small graph
  const hubR = 18 * u;
  const dotR = 5 * u;
  const clamp = (v: number, r: number, max: number) => Math.min(max - r, Math.max(r, v));
  // Hubs sit on an oval that fits the frame, with room above each for its name
  const spots = hubs.map((_, i) => {
    if (hubs.length === 1) return { x: cx, y: cy };
    const a = (2 * Math.PI * i) / hubs.length - (hubs.length === 2 ? Math.PI : Math.PI / 2);
    return { x: clamp(cx + size.w * 0.32 * Math.cos(a), hubR * 2, size.w), y: clamp(cy + 8 * u + size.h * 0.27 * Math.sin(a), hubR + 24 * u, size.h) };
  });
  let nearest = Infinity;
  for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) nearest = Math.min(nearest, Math.hypot(spots[i].x - spots[j].x, spots[i].y - spots[j].y));
  const inner = hubR + 12 * u;
  const spread = Math.max(inner + 6, hubs.length === 1 ? short * 0.42 : Math.min(short * 0.36, nearest / 2.1));

  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];
  const shown: { id: string; topics: string[] }[] = [];

  hubs.forEach((hub, i) => {
    const { x: hx, y: hy } = spots[i];
    nodes.push({ id: hub.id, kind: 'class', x: hx, y: hy, r: hubR, label: hub.label });

    const mine = input.files.filter((f) => (hub.id === 'unsorted' ? !f.classId || !input.classes.find((c) => c.id === f.classId) : f.classId === hub.id));
    const visible = mine.slice(0, MAX_PER_HUB);
    const step = (spread - inner) / Math.sqrt(Math.max(8, visible.length));
    // Skip the turns that point straight up: that's where the class name is
    const turns: number[] = [];
    for (let t = 0; turns.length <= visible.length; t++) if (Math.sin(t * GOLDEN) > -0.86) turns.push(t);
    const place = (n: number) => {
      const k = turns[n];
      const rad = inner + step * Math.sqrt(n + 1);
      return { x: clamp(hx + rad * Math.cos(k * GOLDEN), dotR + 12 * u, size.w), y: clamp(hy + rad * Math.sin(k * GOLDEN), dotR + 12 * u, size.h) };
    };
    visible.forEach((f, k) => {
      nodes.push({ id: f.id, kind: 'file', r: dotR, ...place(k) });
      links.push({ a: hub.id, b: f.id, kind: 'class' });
      shown.push({ id: f.id, topics: f.topics });
    });
    if (mine.length > MAX_PER_HUB) {
      const id = `${hub.id}:more`;
      const p = place(MAX_PER_HUB);
      nodes.push({ id, kind: 'more', r: 12 * u, x: clamp(p.x, 12 * u, size.w), y: clamp(p.y, 12 * u, size.h), count: mine.length - MAX_PER_HUB });
      links.push({ a: hub.id, b: id, kind: 'class' });
    }
  });

  const used = new Map<string, number>();
  for (let i = 0; i < shown.length; i++) {
    for (let j = i + 1; j < shown.length; j++) {
      const a = shown[i];
      const b = shown[j];
      if ((used.get(a.id) ?? 0) >= MAX_TOPIC_LINKS) break;
      if ((used.get(b.id) ?? 0) >= MAX_TOPIC_LINKS) continue;
      if (!a.topics.some((t) => b.topics.includes(t))) continue;
      links.push({ a: a.id, b: b.id, kind: 'topic' });
      used.set(a.id, (used.get(a.id) ?? 0) + 1);
      used.set(b.id, (used.get(b.id) ?? 0) + 1);
    }
  }
  return { nodes, links };
}

export type View2D = { k: number; x: number; y: number };
export const HOME: View2D = { k: 1, x: 0, y: 0 };
export const MAX_ZOOM = 5;

/** Zooms by a factor around a screen point, and never lets the picture leave the frame. */
export function zoomAt(v: View2D, factor: number, at: { x: number; y: number }, size: { w: number; h: number }): View2D {
  const k = Math.min(MAX_ZOOM, Math.max(1, v.k * factor));
  const f = k / v.k;
  return hold({ k, x: at.x - (at.x - v.x) * f, y: at.y - (at.y - v.y) * f }, size);
}

export function hold(v: View2D, size: { w: number; h: number }): View2D {
  const fit = (p: number, len: number) => Math.min(0, Math.max(len - len * v.k, p));
  return { k: v.k, x: fit(v.x, size.w), y: fit(v.y, size.h) };
}
