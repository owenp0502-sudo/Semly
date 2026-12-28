import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { AnswerView } from '../AnswerView';
import { toTurns } from '../askActions';
import { intentOf } from '../intent';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const cite = { fileId: 'f1', title: 'PLS 2010 syllabus', page: 2, kind: 'page' as const, quote: 'Late papers lose 10% per day.' };

test('the answer reads as one reply, with one small line of sources that opens on a tap', async () => {
  const other = { ...cite, title: 'Lecture 7', fileId: 'f2', page: 4, quote: 'Quizzes cannot be made up.' };
  await render(<AnswerView result={{ status: 'answered', removed: 1, claims: [{ text: 'Late papers lose 10% per day', cites: [cite] }, { text: 'Quizzes cannot be made up.', cites: [other, cite] }] }} />);
  expect(screen.getByText('Late papers lose 10% per day. Quizzes cannot be made up.')).toBeTruthy();
  expect(screen.queryByText('“Late papers lose 10% per day.”')).toBeNull();
  expect(screen.getAllByRole('button')).toHaveLength(1);
  await fireEvent.press(screen.getByRole('button', { name: 'Sources: PLS 2010 syllabus, p. 2; Lecture 7, p. 4' }));
  expect(screen.getByText('“Late papers lose 10% per day.”')).toBeTruthy();
  expect(screen.getByText(/Left out one sentence/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Open PLS 2010 syllabus, p. 2' }));
  expect(router.push).toHaveBeenCalledWith('/file/f1?page=2');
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

test('saying hi gets an introduction without using a question; real questions still go through', async () => {
  for (const q of ['hi', 'Hey Sem!', 'who are you?', 'What’s your name?', 'thanks']) expect(intentOf(q)).toEqual({ kind: 'about' });
  for (const q of ['hi when is my final', 'who are you guys reading in week 3', 'what are you allowed to bring']) expect(intentOf(q)).toBeNull();
});
