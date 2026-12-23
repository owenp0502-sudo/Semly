import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { AnswerView } from '../AnswerView';
import { toTurns } from '../askActions';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const cite = { fileId: 'f1', title: 'PLS 2010 syllabus', page: 2, kind: 'page' as const, quote: 'Late papers lose 10% per day.' };

test('each sentence shows its source; tapping shows the exact words, then opens the page', async () => {
  await render(<AnswerView result={{ status: 'answered', removed: 1, claims: [{ text: 'Late papers lose 10% per day.', cites: [cite] }] }} />);
  expect(screen.queryByText('“Late papers lose 10% per day.”')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Source: PLS 2010 syllabus, page 2' }));
  expect(screen.getByText('“Late papers lose 10% per day.”')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Open page 2' }));
  expect(router.push).toHaveBeenCalledWith('/file/f1?page=2');
  expect(screen.getByText(/Left out one sentence/)).toBeTruthy();
});

test('no evidence is said plainly, and a failure can be tried again', async () => {
  await render(<AnswerView result={{ status: 'not_in_files', removed: 0 }} />);
  expect(screen.getByText('That’s not in your files.')).toBeTruthy();
  const again = jest.fn();
  await render(<AnswerView result={{ status: 'failed', reason: 'busy' }} onRetry={again} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  expect(again).toHaveBeenCalled();
});

test('saved messages become pairs again; a broken one is skipped', () => {
  const a = { status: 'not_in_files', removed: 0 };
  const turns = toTurns([
    { id: '1', class_id: null, role: 'user', content: 'A?', sources: null },
    { id: '2', class_id: null, role: 'user', content: 'B?', sources: null },
    { id: '3', class_id: null, role: 'assistant', content: '', sources: a },
  ]);
  expect(turns).toEqual([{ id: '2', question: 'B?', classId: null, result: a }]);
});
