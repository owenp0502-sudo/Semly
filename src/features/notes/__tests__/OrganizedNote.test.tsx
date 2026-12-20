import { fireEvent, render, screen } from '@testing-library/react-native';
import { OrganizedNote } from '../OrganizedNote';

const note = {
  title: 'Federalism',
  sections: [
    { heading: 'Madison on faction', lines: [{ text: 'Causes can’t be removed', depth: 0 as const }, { text: 'Madison: control effects', depth: 1 as const }], pages: [2] },
  ],
};

test('renders the outline with dashes and a page button', async () => {
  const onOpenPage = jest.fn();
  await render(<OrganizedNote note={note} pageThumbs={[null, null]} sourceKind="images" onOpenPage={onOpenPage} />);
  expect(screen.getByText('Madison on faction')).toBeTruthy();
  const line = screen.getByText('– Madison: control effects');
  expect(line).toHaveStyle({ paddingLeft: 18 });
  await fireEvent.press(screen.getByRole('button', { name: 'Page 2' }));
  expect(onOpenPage).toHaveBeenCalledWith(2);
});

test('text notes point at the text', async () => {
  await render(<OrganizedNote note={note} pageThumbs={[]} sourceKind="text" onOpenPage={() => {}} />);
  expect(screen.getByRole('button', { name: 'From your text' })).toBeTruthy();
});
