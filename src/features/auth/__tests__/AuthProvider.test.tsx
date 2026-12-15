import { render, waitFor } from '@testing-library/react-native';
import { AuthProvider, useAuth } from '../AuthProvider';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () => Promise.resolve({ data: { session: { user: { id: 'u1' } } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: () => new Promise((r) => setTimeout(() => r({ data: { id: 'u1', onboarded_at: '2026-12-01' } }), 20)) }),
      }),
    }),
  },
}));

test('never reports "loaded" for a signed-in user before their profile arrives', async () => {
  const seen: { loading: boolean; userId: string | null; hasProfile: boolean }[] = [];
  function Probe() {
    const a = useAuth();
    seen.push({ loading: a.loading, userId: a.userId, hasProfile: !!a.profile });
    return null;
  }
  await render(<AuthProvider><Probe /></AuthProvider>);
  await waitFor(() => expect(seen.some((s) => s.hasProfile)).toBe(true));
  expect(seen.filter((s) => !s.loading && s.userId && !s.hasProfile)).toEqual([]);
});
