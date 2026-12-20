import { layoutGraph } from '../graph';

const size = { w: 800, h: 600 };
const inBounds = (n: { x: number; y: number; r: number }) => n.x - n.r >= 0 && n.x + n.r <= size.w && n.y - n.r >= 0 && n.y + n.r <= size.h;

test('empty vault lays out nothing', () => {
  expect(layoutGraph({ classes: [], files: [] }, size)).toEqual({ nodes: [], links: [] });
});

test('one class with files', () => {
  const g = layoutGraph({ classes: [{ id: 'a', label: 'PLS 2010' }], files: [{ id: 'f1', classId: 'a', topics: ['x'] }, { id: 'f2', classId: 'a', topics: ['x'] }] }, size);
  expect(g.nodes.filter((n) => n.kind === 'class')).toHaveLength(1);
  expect(g.nodes.every(inBounds)).toBe(true);
  expect(g.links.filter((l) => l.kind === 'class')).toHaveLength(2);
  expect(g.links.filter((l) => l.kind === 'topic')).toEqual([{ a: 'f1', b: 'f2', kind: 'topic' }]);
});

test('unsorted files get their own hub', () => {
  const g = layoutGraph({ classes: [{ id: 'a', label: 'PLS' }], files: [{ id: 'f1', classId: null, topics: [] }] }, size);
  expect(g.nodes.find((n) => n.id === 'unsorted')?.kind).toBe('class');
});

test('200 files in one class collapse past 60', () => {
  const files = Array.from({ length: 200 }, (_, i) => ({ id: `f${i}`, classId: 'a', topics: ['same'] }));
  const g = layoutGraph({ classes: [{ id: 'a', label: 'PLS' }], files }, size);
  expect(g.nodes.filter((n) => n.kind === 'file')).toHaveLength(60);
  expect(g.nodes.find((n) => n.kind === 'more')?.count).toBe(140);
  expect(g.nodes.every(inBounds)).toBe(true);
  const perFile = new Map<string, number>();
  for (const l of g.links.filter((l) => l.kind === 'topic')) for (const k of [l.a, l.b]) perFile.set(k, (perFile.get(k) ?? 0) + 1);
  expect(Math.max(...perFile.values())).toBeLessThanOrEqual(3);
});

test('layout is deterministic', () => {
  const input = { classes: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], files: [{ id: 'f', classId: 'b', topics: [] }] };
  expect(layoutGraph(input, size)).toEqual(layoutGraph(input, size));
});
