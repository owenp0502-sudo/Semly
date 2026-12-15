import { fireEvent, render, screen } from '@testing-library/react-native';
import SignIn from '@/app/sign-in';

const mockOAuth = jest.fn((_a: unknown) => Promise.resolve({ error: null }));
jest.mock('@/lib/supabase', () => ({ supabase: { auth: { signInWithOAuth: (a: unknown) => mockOAuth(a), signInWithOtp: jest.fn() } } }));
jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({ next: '/add' }) }));

test('Google is the first choice and starts Google sign-in', async () => {
  await render(<SignIn />);
  const buttons = screen.getAllByRole('button');
  expect(buttons[0]).toHaveAccessibleName('Continue with Google');
  expect(screen.getByText('or use your email')).toBeTruthy();
  await fireEvent.press(buttons[0]);
  expect(mockOAuth).toHaveBeenCalledWith(expect.objectContaining({ provider: 'google' }));
});
