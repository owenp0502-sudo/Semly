import { pageCount, pickSources } from '../../../../supabase/functions/_shared/organize';

const f = (id: string, o: Partial<{ class_id: string | null; doc_type: string; status: string; topics: string[]; page_paths: string[]; text: string; mime: string; created_at: string }> = {}) => ({
  id, class_id: 'c1', doc_type: 'lecture', status: 'ready', topics: [], page_paths: ['p'], text: '', mime: 'image/jpeg', created_at: '2026-01-01', ...o,
});

test('page count prefers page images, then marked pages, then one', () => {
  expect(pageCount(f('a', { page_paths: ['1', '2', '3'] }))).toBe(3);
  expect(pageCount(f('a', { page_paths: [], text: '[[page 1]] x [[page 2]] y' }))).toBe(2);
  expect(pageCount(f('a', { page_paths: [], text: 'typed' }))).toBe(1);
});

test('related sources: same class, study kinds, shared topics first then newest, at most two, 20 pages', () => {
  const note = f('A', { doc_type: 'notes', topics: ['Federalism', 'faction'], page_paths: ['1', '2'] });
  const others = [
    f('old', { topics: ['federalism'], created_at: '2026-01-01' }),
    f('new', { topics: ['federalism'], created_at: '2026-02-01' }),
    f('best', { topics: ['federalism', 'Faction'], created_at: '2025-01-01' }),
    f('other-class', { class_id: 'c2', topics: ['federalism', 'faction'] }),
    f('exam', { doc_type: 'exam', topics: ['federalism', 'faction'] }),
    f('failed', { status: 'failed', topics: ['federalism'] }),
    f('unrelated', { topics: ['budgets'] }),
    f('A', { topics: ['federalism'] }),
  ];
  expect(pickSources(note, others).map((s) => [s.key, s.file.id])).toEqual([['A', 'A'], ['B', 'best'], ['C', 'new']]);
});

test('the page budget keeps the note and skips files that do not fit', () => {
  const note = f('A', { topics: ['x'], page_paths: Array(15).fill('p') });
  const big = f('big', { topics: ['x', 'x2'], page_paths: Array(8).fill('p') });
  const small = f('small', { topics: ['x'], page_paths: Array(5).fill('p') });
  const picked = pickSources({ ...note, topics: ['x', 'x2'] }, [big, small]);
  expect(picked.map((s) => [s.key, s.file.id, s.pages])).toEqual([['A', 'A', 15], ['B', 'small', 5]]);
  const huge = pickSources(f('A', { page_paths: Array(30).fill('p') }), []);
  expect(huge[0].pages).toBe(20);
});

test('a note with no class gets no related files', () => {
  expect(pickSources(f('A', { class_id: null, topics: ['x'] }), [f('b', { class_id: null, topics: ['x'] })])).toHaveLength(1);
});
