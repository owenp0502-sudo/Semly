import { collectMyData, deleteAccount } from '../account';
import { homeScreenSteps } from '../homeScreen';

const mockInvoke = jest.fn();
let mockFail = '';
jest.mock('@/lib/supabase', () => ({
  supabase: {
    functions: { invoke: (n: string, o: unknown) => mockInvoke(n, o) },
    from: (t: string) => ({
      select: () => {
        const r = { data: [{ id: `${t}1` }], error: mockFail === t ? { message: 'no' } : null };
        return Object.assign(Promise.resolve(r), {
          eq: () => ({ maybeSingle: async () => ({ data: { id: 'u1', name: 'Ana', calendar_token: 'secret', stripe_customer_id: 'cus' }, error: null }) }),
        });
      },
    }),
  },
}));

test('the export holds the student’s data but not the private calendar link', async () => {
  mockFail = '';
  const text = (await collectMyData('u1'))!;
  const out = JSON.parse(text);
  expect(out.profile).toEqual({ id: 'u1', name: 'Ana' });
  expect(out.items).toEqual([{ id: 'items1' }]);
  expect(text).not.toContain('secret');
});

test('a partial export is not handed over', async () => {
  mockFail = 'items';
  await expect(collectMyData('u1')).resolves.toBeNull();
});

test('deleting reports success only when the server says so', async () => {
  mockInvoke.mockResolvedValueOnce({ data: { status: 'deleted' }, error: null });
  await expect(deleteAccount()).resolves.toBe(true);
  expect(mockInvoke).toHaveBeenCalledWith('delete-account', { body: { confirm: 'DELETE' } });
  mockInvoke.mockResolvedValueOnce({ data: null, error: { message: '500' } });
  await expect(deleteAccount()).resolves.toBe(false);
  mockInvoke.mockRejectedValueOnce(new Error('offline'));
  await expect(deleteAccount()).resolves.toBe(false);
});

test('home screen steps fit the phone, and hide once added or on a computer', () => {
  expect(homeScreenSteps({ platform: 'web', ua: 'iPhone', standalone: false })).toMatch(/Share/);
  expect(homeScreenSteps({ platform: 'web', ua: 'Android', standalone: false })).toMatch(/three dots/);
  expect(homeScreenSteps({ platform: 'web', ua: 'iPhone', standalone: true })).toBeNull();
  expect(homeScreenSteps({ platform: 'web', ua: 'Macintosh', standalone: false })).toBeNull();
  expect(homeScreenSteps({ platform: 'ios', ua: '', standalone: false })).toBeNull();
});
