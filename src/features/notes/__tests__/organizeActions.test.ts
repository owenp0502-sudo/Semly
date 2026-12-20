import { organizeFile, shouldAutoOrganize } from '../organizeActions';

const mockInvoke = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: { functions: { invoke: (...a: unknown[]) => mockInvoke(...a) } } }));

const filedNotes = { status: 'filed' as const, classId: 'c1', suggestedClassId: null, folder: 'notes', title: 'x', suggestions: 0 };

test('auto-organize only for filed notes when the switch is on', () => {
  expect(shouldAutoOrganize({ auto_organize: true }, filedNotes)).toBe(true);
  expect(shouldAutoOrganize({ auto_organize: false }, filedNotes)).toBe(false);
  expect(shouldAutoOrganize({ auto_organize: true }, { ...filedNotes, folder: 'lectures' })).toBe(false);
  expect(shouldAutoOrganize({ auto_organize: true }, 'too_big')).toBe(false);
  expect(shouldAutoOrganize(null, filedNotes)).toBe(false);
});

test('a function error is an ai_error', async () => {
  mockInvoke.mockResolvedValue({ data: null, error: { message: 'x' } });
  await expect(organizeFile('f1')).resolves.toEqual({ status: 'failed', reason: 'ai_error' });
  expect(mockInvoke).toHaveBeenCalledWith('organize', { body: { fileId: 'f1' } });
});
