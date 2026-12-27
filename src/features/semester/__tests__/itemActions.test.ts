import { applyChanges, saveItem } from '../itemActions';

const mockCalls: [string, unknown, string?][] = [];
let mockError: unknown = null;
jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => ({
      update: (p: unknown) => ({ eq: async (_: string, id: string) => { mockCalls.push(['update', p, id]); return { error: mockError }; } }),
      delete: () => ({ eq: async (_: string, id: string) => { mockCalls.push(['delete', null, id]); return { error: mockError }; } }),
      upsert: async (p: unknown) => { mockCalls.push(['upsert', p]); return { error: mockError }; },
      insert: (p: unknown) => ({ select: () => ({ single: async () => { mockCalls.push(['insert', p]); return { data: { id: 'new' }, error: mockError }; } }) }),
    }),
  },
}));
beforeEach(() => { mockCalls.length = 0; mockError = null; });

const item = { id: 'i1', class_id: 'c1', title: 'Midterm', type: 'exam', due_at: '2027-03-15T12:00:00Z', week: null, weight: 25, needs_confirmation: false, status: 'open' } as never;
const change = { itemId: 'i1', classId: 'c1', title: 'Midterm', type: 'exam', from: '2027-03-15', to: '2027-03-19', oldWeight: 25, weight: null, quote: 'q', sure: true } as const;

test('an edited deadline no longer belongs to the syllabus, so a re-scan leaves it alone', async () => {
  await saveItem('i1', { class_id: 'c1', title: ' Midterm ', type: 'exam', due: null, weight: 25 });
  expect(mockCalls[0]).toEqual(['update', { class_id: 'c1', title: 'Midterm', type: 'exam', due_at: null, weight: 25, needs_confirmation: true, source_file_id: null }, 'i1']);
});

test('moving keeps the weight, and undo puts the old date back and takes added ones out', async () => {
  const { failed, undo } = await applyChanges('u1', [{ ...change, kind: 'move' }, { ...change, kind: 'add', itemId: null, title: 'Quiz 5', weight: 5 }], [item]);
  expect(failed).toBe(0);
  expect(mockCalls[0][1]).toMatchObject({ due_at: '2027-03-19T12:00:00Z', weight: 25 });
  mockCalls.length = 0;
  expect(await undo()).toBe(true);
  expect(mockCalls).toEqual([['upsert', expect.objectContaining({ id: 'i1', user_id: 'u1', due_at: '2027-03-15T12:00:00Z' })], ['delete', null, 'new']]);
});

test('changes that don’t save are counted', async () => {
  mockError = { message: 'offline' };
  expect((await applyChanges('u1', [{ ...change, kind: 'cancel' }], [item])).failed).toBe(1);
});
