import { fireEvent, render, screen } from '@testing-library/react-native';
import { OrganizedNote, type NoteSources } from '../OrganizedNote';
import { organizeMessage } from '../organizeActions';

const v1 = {
  title: 'Federalism',
  sections: [
    { heading: 'Madison on faction', lines: [{ text: 'Causes can’t be removed', depth: 0 as const }, { text: 'Madison: control effects', depth: 1 as const }], pages: [2] },
  ],
};
const ref = (source: string, page: number) => ({ source, page, quote: 'q q q' });
const v2 = {
  version: 2 as const,
  title: 'Federalism',
  summary: [{ text: 'A large republic controls faction.', ref: ref('B', 12) }],
  dropped: 3,
  sections: [
    {
      heading: 'Why factions form',
      blocks: [
        { type: 'term' as const, term: 'Faction', definition: 'a group united by a shared interest', ref: ref('A', 1) },
        { type: 'point' as const, text: 'Control the effects', depth: 1 as const, ref: ref('A', 2) },
        { type: 'example' as const, text: 'The 1787 compromise', ref: ref('B', 12) },
        { type: 'figure' as const, caption: 'The three branches', box: [100, 100, 600, 900] as [number, number, number, number], ref: ref('A', 2) },
        { type: 'table' as const, columns: ['Branch', 'Check'], rows: [{ cells: ['President', 'veto'], ref: ref('A', 2) }] },
        { type: 'steps' as const, items: [{ text: 'Congress passes a bill', ref: ref('A', 2) }, { text: 'President signs or vetoes', ref: ref('A', 2) }] },
      ],
    },
  ],
};
const sources: NoteSources = {
  A: { title: 'Feb 23 notes', thumbs: ['a1', 'a2'], kind: 'images' },
  B: { title: 'Lecture 7', thumbs: [], kind: 'pdf' },
};

test('an old outline still renders with dashes and a page button', async () => {
  const onOpenPage = jest.fn();
  await render(<OrganizedNote note={v1} sources={{ A: { title: 'n', thumbs: [null, null], kind: 'images' } }} onOpenPage={onOpenPage} />);
  expect(screen.getByText('Madison on faction')).toBeTruthy();
  expect(screen.getByText('– Madison: control effects')).toHaveStyle({ paddingLeft: 18 });
  await fireEvent.press(screen.getByRole('button', { name: 'Page 2' }));
  expect(onOpenPage).toHaveBeenCalledWith('A', 2);
});

test('old text notes point at the text', async () => {
  await render(<OrganizedNote note={v1} sources={{ A: { title: 'n', thumbs: [], kind: 'text' } }} onOpenPage={() => {}} />);
  expect(screen.getByRole('button', { name: 'From your text' })).toBeTruthy();
});

test('a study note renders every kind of block', async () => {
  await render(<OrganizedNote note={v2} sources={sources} onOpenPage={() => {}} />);
  expect(screen.getByText('A large republic controls faction.')).toBeTruthy();
  expect(screen.getByText('Faction', { exact: true })).toBeTruthy();
  expect(screen.getByText('a group united by a shared interest')).toBeTruthy();
  expect(screen.getByText('– Control the effects')).toHaveStyle({ paddingLeft: 18 });
  expect(screen.getByText('Example')).toBeTruthy();
  expect(screen.getByText('The 1787 compromise')).toBeTruthy();
  expect(screen.getByLabelText('The three branches, cropped from page 2 of Feb 23 notes')).toBeTruthy();
  expect(screen.getByText('Branch')).toBeTruthy();
  expect(screen.getByText('veto')).toBeTruthy();
  expect(screen.getByText('Congress passes a bill')).toBeTruthy();
  expect(screen.getByText('2.')).toBeTruthy();
});

test('evidence from another file is labelled with its title and opens that file', async () => {
  const onOpenPage = jest.fn();
  await render(<OrganizedNote note={v2} sources={sources} onOpenPage={onOpenPage} />);
  const refs = screen.getAllByRole('button', { name: 'Lecture 7, p. 12' });
  expect(refs.length).toBeGreaterThan(0);
  await fireEvent.press(refs[0]);
  expect(onOpenPage).toHaveBeenCalledWith('B', 12);
  expect(screen.getAllByRole('button', { name: 'Page 2' }).length).toBeGreaterThan(0);
});

test('says how many parts were left out', async () => {
  await render(<OrganizedNote note={v2} sources={sources} onOpenPage={() => {}} />);
  expect(screen.getByText('3 parts left out because Semly couldn’t find them in your files.')).toBeTruthy();
  await render(<OrganizedNote note={{ ...v2, dropped: 1 }} sources={sources} onOpenPage={() => {}} />);
  expect(screen.getByText('1 part left out because Semly couldn’t find it in your files.')).toBeTruthy();
});

test('not enough evidence has its own message', () => {
  expect(organizeMessage({ status: 'not_enough_evidence' })).toBe('Semly couldn’t back up enough of this note with your files to organize it.');
});
