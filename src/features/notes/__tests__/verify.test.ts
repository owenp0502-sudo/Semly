import { normalizeStudyNote, toOutline, isStudyNote } from '../../../../supabase/functions/_shared/organize';
import { fuzzyContains, pageText, supports, verifyStudyNote } from '../../../../supabase/functions/_shared/verify';

const srcs = [{ key: 'A', pages: 2 }, { key: 'B', pages: 12 }];
const texts = {
  A: 'Federalism - Feb 23. Madison fed 10: faction = can’t remove causes -> control effects. large republic!! Separation of powers: checks + balances, pres veto / override.',
  B: 'Lecture 7 Federalism. Federalist No. 10 argues a large republic controls faction. Example: the 1787 Convention compromise. Figure 3: the three branches.',
};
const ref = (source: string, page: number, quote: string) => ({ source, page, quote });

const raw = {
  title: 'Federalism',
  summary: [{ text: 'A large republic controls faction.', ref: ref('B', 1, 'a large republic controls faction') }],
  sections: [
    {
      heading: 'Faction',
      blocks: [
        { type: 'term', term: 'Faction', definition: 'causes can’t be removed', ref: ref('A', 1, 'faction = can’t remove causes') },
        { type: 'point', text: 'Control the effects', depth: 1, ref: ref('A', 1, 'control effects') },
        { type: 'point', text: 'Invented claim', depth: 0, ref: ref('A', 1, 'the senate elects judges') },
        { type: 'example', text: 'The 1787 compromise', ref: ref('A', 1, 'the 1787 Convention compromise') },
        { type: 'figure', caption: 'Three branches', box: [100, 100, 600, 900], ref: ref('B', 3, 'Figure 3: the three branches') },
        { type: 'figure', caption: 'Bad box', box: [500, 100, 510, 900], ref: ref('B', 3, 'Figure 3: the three branches') },
      ],
    },
    {
      heading: 'Branches',
      blocks: [
        { type: 'table', columns: ['Power', 'Check'], rows: [{ cells: ['President', 'veto'], ref: ref('A', 2, 'pres veto / override') }, { cells: ['Court', 'review'], ref: ref('A', 2, 'judicial review Marbury') }] },
        { type: 'steps', items: [{ text: 'Veto', ref: ref('A', 2, 'pres veto') }, { text: 'Override', ref: ref('A', 2, 'veto / override') }] },
      ],
    },
    { heading: 'All made up', blocks: [{ type: 'point', text: 'x', depth: 0, ref: ref('A', 1, 'nothing like this exists here') }] },
    { heading: 'Unknown page', blocks: [{ type: 'point', text: 'y', depth: 0, ref: ref('A', 9, 'control effects') }] },
  ],
};

test('fuzzy quote matching ignores case, spacing and punctuation', () => {
  expect(fuzzyContains(texts.A, 'Faction = can’t  remove causes')).toBe(true);
  expect(fuzzyContains(texts.A, 'large republic')).toBe(true);
  expect(fuzzyContains(texts.A, 'the senate elects judges')).toBe(false);
  expect(fuzzyContains(texts.B, 'federalist no 10 argues large republic controls faction')).toBe(true);
  expect(fuzzyContains(texts.A, '')).toBe(false);
});

test('normalize drops unknown pages and bad boxes', () => {
  const n = normalizeStudyNote(raw, srcs);
  expect(isStudyNote(n)).toBe(true);
  expect(n.sections.find((s) => s.heading === 'Unknown page')).toBeUndefined();
  expect(n.sections[0].blocks.filter((b) => b.type === 'figure')).toHaveLength(1);
});

test('verify keeps only pieces whose quote is in the cited source', () => {
  const v = verifyStudyNote(normalizeStudyNote(raw, srcs), texts);
  const kinds = v.sections[0].blocks.map((b) => b.type);
  expect(kinds).toEqual(['term', 'point', 'figure']);
  expect(v.sections.map((s) => s.heading)).toEqual(['Faction', 'Branches']);
  const table = v.sections[1].blocks[0];
  expect(table.type === 'table' && table.rows.map((r) => r.cells[0])).toEqual(['President']);
  const steps = v.sections[1].blocks[1];
  expect(steps.type === 'steps' && steps.items).toHaveLength(2);
  expect(v.summary).toHaveLength(1);
  // invented point, example quoting the wrong source, judicial-review row, the all-made-up section's point
  expect(v.dropped).toBe(4);
});

test('nothing verified leaves nothing', () => {
  const v = verifyStudyNote(normalizeStudyNote(raw, srcs), { A: 'unrelated', B: 'unrelated' });
  expect(v.sections).toEqual([]);
});

test('outline covers every block type', () => {
  const out = toOutline(verifyStudyNote(normalizeStudyNote(raw, srcs), texts));
  expect(out).toContain('Faction: causes can’t be removed');
  expect(out).toContain('  – Control the effects');
  expect(out).toContain('[Figure] Three branches');
  expect(out).toContain('Power | Check');
  expect(out).toContain('1. Veto');
});

test('version 1 notes are recognized as old', () => {
  expect(isStudyNote({ title: 'x', sections: [{ heading: 'h', lines: [], pages: [1] }] })).toBe(false);
});

test('a claim must say only what its quote says', () => {
  expect(supports('Control the effects', 'control effects')).toBe(true);
  expect(supports('Faction: causes can’t be removed', 'faction = can’t remove causes')).toBe(true);
  expect(supports('President | veto', 'pres veto / override')).toBe(true); // abbreviations expand
  expect(supports('Control the effects of the senate and courts', 'control effects')).toBe(false);
  expect(supports('Federalist 51 says faction', 'Federalist No. 10 argues faction')).toBe(false); // numbers must match
  expect(supports('Federalist 10', 'Federalist No. 10')).toBe(true);
});

test('a quote must be on the page it cites when the text marks pages', () => {
  const t = '[[page 1]] alpha beta gamma [[page 2]] delta epsilon zeta';
  expect(pageText(t, 1)).toContain('alpha');
  expect(pageText(t, 1)).not.toContain('delta');
  expect(pageText('no markers here', 3)).toBe('no markers here');
  const note = normalizeStudyNote(
    { title: 't', summary: [], sections: [{ heading: 'h', blocks: [
      { type: 'point', text: 'delta epsilon', depth: 0, ref: ref('A', 1, 'delta epsilon') },
      { type: 'point', text: 'delta epsilon zeta', depth: 0, ref: ref('A', 2, 'delta epsilon zeta') },
    ] }] },
    [{ key: 'A', pages: 2 }],
  );
  const v = verifyStudyNote(note, { A: t });
  expect(v.sections[0].blocks).toHaveLength(1);
  expect(v.dropped).toBe(1);
});

test('an added claim on a real quote is dropped', () => {
  const note = normalizeStudyNote(
    { title: 't', summary: [], sections: [{ heading: 'h', blocks: [{ type: 'point', text: 'Madison says to control effects of the senate', depth: 0, ref: ref('A', 1, 'control effects') }] }] },
    srcs,
  );
  expect(verifyStudyNote(note, texts).sections).toEqual([]);
});

test('a figure needs a page image to crop from', () => {
  const blocks = [{ type: 'figure', caption: 'Three branches', box: [100, 100, 600, 900], ref: ref('A', 1, 'Figure 3: the three branches') }];
  const n = normalizeStudyNote({ title: 't', summary: [], sections: [{ heading: 'h', blocks }] }, [{ key: 'A', pages: 1, images: false }]);
  expect(n.sections).toEqual([]);
});

test('a line in a grading list says what something is worth, and nothing more', () => {
  expect(supports('The final exam is worth 35% of your grade.', 'Final exam 35%')).toBe(true);
  expect(supports('The final exam is worth 45% of your grade.', 'Final exam 35%')).toBe(false);
  expect(supports('The midterm is worth 35% of your grade.', 'Final exam 35%')).toBe(false);
  expect(supports('Homework is worth your grade.', 'Late homework loses points')).toBe(false);
});
