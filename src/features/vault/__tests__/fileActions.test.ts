import { deleteFile, moveFile } from '../fileActions';

const mockRemove = jest.fn();
const mockDelete = jest.fn();
const mockUpdate = jest.fn();
jest.mock('@/lib/supabase', () => ({
  supabase: {
    storage: { from: () => ({ remove: (p: string[]) => mockRemove(p) }) },
    from: () => ({
      delete: () => ({ eq: (_c: string, id: string) => mockDelete(id) }),
      update: (patch: unknown) => ({ eq: (_c: string, id: string) => mockUpdate(patch, id) }),
    }),
  },
}));

beforeEach(() => {
  [mockRemove, mockDelete, mockUpdate].forEach((m) => m.mockReset());
  mockDelete.mockResolvedValue({ error: null });
  mockUpdate.mockResolvedValue({ error: null });
});

test('delete removes every page, then the row', async () => {
  mockRemove.mockResolvedValue({ error: null });
  const r = await deleteFile({ id: 'f1', storage_path: 'u/f1/1-a.jpg', page_paths: ['u/f1/1-a.jpg', 'u/f1/2-b.jpg'] });
  expect(mockRemove).toHaveBeenCalledWith(['u/f1/1-a.jpg', 'u/f1/2-b.jpg']);
  expect(mockDelete).toHaveBeenCalledWith('f1');
  expect(r).toBe('deleted');
});

test('a storage failure still deletes the row', async () => {
  mockRemove.mockResolvedValue({ error: { message: 'nope' } });
  const r = await deleteFile({ id: 'f1', storage_path: 'u/f1/a.pdf', page_paths: [] });
  expect(mockRemove).toHaveBeenCalledWith(['u/f1/a.pdf']);
  expect(mockDelete).toHaveBeenCalledWith('f1');
  expect(r).toBe('deleted_storage_failed');
});

test('pasted text has nothing in storage', async () => {
  await deleteFile({ id: 'f2', storage_path: null, page_paths: [] });
  expect(mockRemove).not.toHaveBeenCalled();
  expect(mockDelete).toHaveBeenCalledWith('f2');
});

test('moving to Unsorted clears the class', async () => {
  await moveFile('f1', null, 'lectures');
  expect(mockUpdate).toHaveBeenCalledWith({ class_id: null, folder: 'unsorted', suggested_class_id: null }, 'f1');
});

test('deleting a PDF removes its page images and the original', async () => {
  mockRemove.mockResolvedValue({ error: null });
  await deleteFile({ id: 'f3', storage_path: 'u/f3/0-a.pdf', page_paths: ['u/f3/1-page.jpg'] });
  expect(mockRemove).toHaveBeenCalledWith(['u/f3/1-page.jpg', 'u/f3/0-a.pdf']);
});
