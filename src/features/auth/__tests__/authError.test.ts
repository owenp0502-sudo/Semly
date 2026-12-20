import { authErrorFromUrl } from '../authError';

test('reads a sign-in error Supabase put in the address', () => {
  expect(authErrorFromUrl('https://x.app/#error=server_error&error_code=unexpected_failure&error_description=Unable+to+exchange+external+code%3A+4%2F0A')).toBe(
    'Google sign-in didn’t finish. Try again, or use your email below.',
  );
  expect(authErrorFromUrl('https://x.app/?error=access_denied&error_description=User+denied')).toBe('Google sign-in was cancelled.');
  expect(authErrorFromUrl('https://x.app/?error=x&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired')).toBe(
    'That sign-in link has expired or was already used. Send yourself a new one.',
  );
  expect(authErrorFromUrl('https://x.app/sign-in')).toBeNull();
});
