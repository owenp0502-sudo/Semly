import { normalizeOrganized, toOutline } from '../../../../supabase/functions/_shared/organize';

const raw = {
  title: '  Federalism ',
  sections: [
    { heading: 'Madison on faction', lines: [{ text: 'Causes can’t be removed', depth: 0 }, { text: 'Control effects', depth: 1 }, { text: '  ', depth: 0 }, { text: 'Deep', depth: 9 }], pages: [2, 0, 9] },
    { heading: 'No pages', lines: [{ text: 'x', depth: 0 }], pages: [] },
  ],
};

test('cleans sections, depths and pages', () => {
  const o = normalizeOrganized(raw, 2);
  expect(o.title).toBe('Federalism');
  expect(o.sections[0].lines).toEqual([
    { text: 'Causes can’t be removed', depth: 0 },
    { text: 'Control effects', depth: 1 },
    { text: 'Deep', depth: 3 },
  ]);
  expect(o.sections[0].pages).toEqual([2]);
  expect(o.sections[1].pages).toEqual([1]);
});

test('garbage never throws', () => {
  for (const g of [null, 'x', { sections: 'no' }]) expect(normalizeOrganized(g, 1)).toEqual({ title: 'Notes', sections: [] });
});

test('sections past 40 merge into More instead of being dropped', () => {
  const many = { title: 'Long', sections: Array.from({ length: 60 }, (_, i) => ({ heading: `S${i}`, lines: [{ text: `line ${i}`, depth: 0 }], pages: [1] })) };
  const o = normalizeOrganized(many, 1);
  expect(o.sections).toHaveLength(40);
  expect(o.sections[39].heading).toBe('More');
  expect(o.sections[39].lines.map((l) => l.text)).toContain('line 59');
});

test('outline text uses dashes and indentation', () => {
  const o = normalizeOrganized(raw, 2);
  expect(toOutline(o)).toBe('Federalism\n\nMadison on faction\n– Causes can’t be removed\n  – Control effects\n      – Deep\n\nNo pages\n– x\n');
});
