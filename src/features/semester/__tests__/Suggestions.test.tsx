import { fireEvent, render, screen } from '@testing-library/react-native';
import { Suggestions } from '../Suggestions';

const mockUpdate = jest.fn((_t: string, _p: unknown, _id: string) => Promise.resolve({ error: null }));
jest.mock('@/lib/supabase', () => ({
  supabase: { from: (t: string) => ({ update: (p: unknown) => ({ eq: (_c: string, id: string) => mockUpdate(t, p, id) }) }) },
}));

const items = [{ id: 'i1', class_id: 'c1', title: 'Midterm', type: 'exam', due_at: '2027-03-29T12:00:00Z', week: null, weight: 25, needs_confirmation: false, status: 'open' as const }];
const suggestions = [{ id: 's1', item_id: 'i1', field: 'due_at', old_value: '2027-03-29', new_value: '2027-04-02', source_file_id: 'f1' }];

beforeEach(() => mockUpdate.mockClear());

test('asks in plain words', async () => {
  await render(<Suggestions items={items} suggestions={suggestions} onDone={() => {}} />);
  expect(screen.getByText('Midterm moved to Fri, Apr 2?')).toBeTruthy();
});

test('Update moves the item and closes the suggestion', async () => {
  const onDone = jest.fn();
  await render(<Suggestions items={items} suggestions={suggestions} onDone={onDone} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Update' }));
  expect(mockUpdate).toHaveBeenCalledWith('items', { due_at: '2027-04-02T12:00:00Z', needs_confirmation: false, source_file_id: null }, 'i1');
  expect(mockUpdate).toHaveBeenCalledWith('suggestions', { status: 'accepted' }, 's1');
  expect(onDone).toHaveBeenCalled();
});

test('Dismiss leaves the item alone', async () => {
  await render(<Suggestions items={items} suggestions={suggestions} onDone={() => {}} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Dismiss' }));
  expect(mockUpdate).toHaveBeenCalledTimes(1);
  expect(mockUpdate).toHaveBeenCalledWith('suggestions', { status: 'dismissed' }, 's1');
});
