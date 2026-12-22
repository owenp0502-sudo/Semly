import { fireEvent, render, screen } from '@testing-library/react-native';
import { MonthCalendar } from '../MonthCalendar';
import type { ItemRow } from '../useSemester';

jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const item = { id: 'i1', class_id: 'c1', title: 'Midterm', type: 'exam', due_at: '2026-12-28T12:00:00Z', week: null, weight: 25, needs_confirmation: false, status: 'open' } as ItemRow;

test('blank: real dates, today marked, and nothing on any day', async () => {
  await render(<MonthCalendar today="2026-12-22" items={[]} blankNote="Each deadline gets marked on its day." />);
  expect(screen.getByText('December 2026')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Tue, Dec 22, today, nothing due' })).toBeTruthy();
  expect(screen.queryAllByTestId(/^mark-/)).toHaveLength(0);
  expect(screen.getByText('Each deadline gets marked on its day.')).toBeTruthy();
});

test('a deadline is marked on its day and listed when tapped', async () => {
  await render(<MonthCalendar today="2026-12-22" items={[item]} />);
  expect(screen.getAllByTestId('mark-2026-12-28')).toHaveLength(1);
  expect(screen.getByText('Nothing due today.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Mon, Dec 28, 1 due' }));
  expect(screen.getByText('Midterm')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Next month' }));
  expect(screen.getByText('January 2027')).toBeTruthy();
});
