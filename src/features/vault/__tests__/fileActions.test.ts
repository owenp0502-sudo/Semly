import { acceptClass, deleteFile, moveFile, putBack } from '../fileActions';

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
  await moveFile({ id: 'f1', doc_type: 'lecture' }, null, 'lectures');
  expect(mockUpdate).toHaveBeenCalledWith({ class_id: null, folder: 'unsorted', suggested_class_id: null, doc_type: 'lecture', sorted_by: 'student' }, 'f1');
});

test('moving to another folder is the student’s choice and corrects the kind', async () => {
  await moveFile({ id: 'f1', doc_type: 'assignment' }, 'c1', 'lectures');
  expect(mockUpdate).toHaveBeenCalledWith({ class_id: 'c1', folder: 'lectures', suggested_class_id: null, doc_type: 'lecture', sorted_by: 'student' }, 'f1');
});

test('undo restores everything about where it was', async () => {
  const was = { class_id: null, folder: 'unsorted', suggested_class_id: 'c2', doc_type: 'exam', sorted_by: 'semly' as const };
  await putBack('f1', was);
  expect(mockUpdate).toHaveBeenCalledWith(was, 'f1');
});

test('accepting the suggested class picks the folder from the kind of file', async () => {
  await acceptClass({ id: 'f1', doc_type: 'exam' }, 'c1');
  expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({ class_id: 'c1', folder: 'assignments', doc_type: 'exam' }), 'f1');
});

test('deleting a PDF removes its page images and the original', async () => {
  mockRemove.mockResolvedValue({ error: null });
  await deleteFile({ id: 'f3', storage_path: 'u/f3/0-a.pdf', page_paths: ['u/f3/1-page.jpg'] });
  expect(mockRemove).toHaveBeenCalledWith(['u/f3/1-page.jpg', 'u/f3/0-a.pdf']);
});
