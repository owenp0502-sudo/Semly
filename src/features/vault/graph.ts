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
  const ring = hubs.length === 1 ? 0 : short * 0.3;
  const spread = hubs.length === 1 ? short * 0.4 : Math.min(short * 0.2, (2 * Math.PI * ring) / hubs.length / 2.2);
  const clamp = (v: number, r: number, max: number) => Math.min(max - r, Math.max(r, v));

  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];
  const shown: { id: string; topics: string[] }[] = [];

  hubs.forEach((hub, i) => {
    const a = (2 * Math.PI * i) / hubs.length - Math.PI / 2;
    const hx = clamp(cx + ring * Math.cos(a), 18, size.w);
    const hy = clamp(cy + ring * Math.sin(a), 18, size.h);
    nodes.push({ id: hub.id, kind: 'class', x: hx, y: hy, r: 18, label: hub.label });

    const mine = input.files.filter((f) => (hub.id === 'unsorted' ? !f.classId || !input.classes.find((c) => c.id === f.classId) : f.classId === hub.id));
    const visible = mine.slice(0, MAX_PER_HUB);
    const step = Math.max(2, (spread - 28) / Math.sqrt(MAX_PER_HUB));
    const place = (k: number) => {
      const rad = 28 + step * Math.sqrt(k + 1);
      return { x: clamp(hx + rad * Math.cos(k * GOLDEN), 6, size.w), y: clamp(hy + rad * Math.sin(k * GOLDEN), 6, size.h) };
    };
    visible.forEach((f, k) => {
      nodes.push({ id: f.id, kind: 'file', r: 5, ...place(k) });
      links.push({ a: hub.id, b: f.id, kind: 'class' });
      shown.push({ id: f.id, topics: f.topics });
    });
    if (mine.length > MAX_PER_HUB) {
      const id = `${hub.id}:more`;
      const p = place(MAX_PER_HUB);
      nodes.push({ id, kind: 'more', r: 12, x: clamp(p.x, 12, size.w), y: clamp(p.y, 12, size.h), count: mine.length - MAX_PER_HUB });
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
