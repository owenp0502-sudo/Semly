import { addUpload, MAX_BYTES } from '../upload';

const mockInsert = jest.fn();
const mockUpdate = jest.fn();
const mockUpload = jest.fn();
const mockInvoke = jest.fn();

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: { getSession: () => Promise.resolve({ data: { session: { user: { id: 'u1' } } } }) },
    from: () => ({
      insert: (row: unknown) => ({ select: () => ({ single: () => mockInsert(row) }) }),
      update: (patch: unknown) => ({ eq: (_c: string, id: string) => mockUpdate(patch, id) }),
    }),
    storage: { from: () => ({ upload: (...a: unknown[]) => mockUpload(...a) }) },
    functions: { invoke: (...a: unknown[]) => mockInvoke(...a) },
  },
}));

const mockRender = jest.fn((_u: string) => Promise.resolve([] as unknown[]));
jest.mock('../pdfPages', () => ({ renderPdfPages: (u: string) => mockRender(u) }));

global.fetch = jest.fn(() => Promise.resolve({ blob: () => Promise.resolve('BLOB') })) as never;

beforeEach(() => {
  [mockInsert, mockUpdate, mockUpload, mockInvoke].forEach((m) => m.mockReset());
  mockRender.mockReset();
  mockRender.mockResolvedValue([]);
  mockInsert.mockResolvedValue({ data: { id: 'f1' }, error: null });
  mockUpdate.mockResolvedValue({ error: null });
  mockUpload.mockResolvedValue({ error: null });
  mockInvoke.mockResolvedValue({ data: { status: 'filed', classId: null, suggestedClassId: null, folder: 'unsorted', title: 'x', suggestions: 0 }, error: null });
});

const pdf = { uri: 'blob:x', name: 'syllabus.pdf', mime: 'application/pdf', size: 1000 };

test('a file over 20 MB is refused before uploading', async () => {
  const r = await addUpload({ kind: 'files', files: [{ ...pdf, size: MAX_BYTES + 1 }] });
  expect(r.result).toBe('too_big');
  expect(mockUpload).not.toHaveBeenCalled();
  expect(mockInsert).not.toHaveBeenCalled();
});

test('unsupported types are refused', async () => {
  const r = await addUpload({ kind: 'files', files: [{ ...pdf, mime: 'application/zip', name: 'a.zip' }] });
  expect(r.result).toBe('unsupported');
  expect(mockUpload).not.toHaveBeenCalled();
});

test('pasted text skips storage and is sent to ingest', async () => {
  const r = await addUpload({ kind: 'text', text: 'PLS 2010 syllabus...' });
  expect(mockUpload).not.toHaveBeenCalled();
  expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'u1', mime: 'text/plain', text: 'PLS 2010 syllabus...' }));
  expect(mockInvoke).toHaveBeenCalledWith('ingest', { body: { fileId: 'f1' } });
  expect(r).toEqual({ fileId: 'f1', result: expect.objectContaining({ status: 'filed' }) });
});

test('photos of one syllabus become one file with several pages', async () => {
  const img = { uri: 'blob:i', name: 'p.jpg', mime: 'image/jpeg', size: 10 };
  await addUpload({ kind: 'files', files: [img, { ...img, name: 'p2.jpg' }] });
  expect(mockInsert).toHaveBeenCalledTimes(1);
  expect(mockUpload).toHaveBeenCalledTimes(2);
  expect(mockUpload.mock.calls[0][0]).toMatch(/^u1\/f1\//);
  expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({ page_paths: [expect.stringMatching(/^u1\/f1\/1-/), expect.stringMatching(/^u1\/f1\/2-/)] }), 'f1');
});

test('a storage error marks the file failed as unreadable', async () => {
  mockUpload.mockResolvedValue({ error: { message: 'denied' } });
  const r = await addUpload({ kind: 'files', files: [pdf] });
  expect(r.result).toEqual({ status: 'failed', reason: 'unreadable' });
  expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({ status: 'failed' }), 'f1');
  expect(mockInvoke).not.toHaveBeenCalled();
});

test('a function error is an ai_error', async () => {
  mockInvoke.mockResolvedValue({ data: null, error: { message: 'boom' } });
  const r = await addUpload({ kind: 'files', files: [pdf] });
  expect(r.result).toEqual({ status: 'failed', reason: 'ai_error' });
});

test('a PDF keeps the original and adds page images', async () => {
  mockRender.mockResolvedValue(['JPEG1', 'JPEG2']);
  await addUpload({ kind: 'files', files: [pdf] });
  expect(mockUpload).toHaveBeenCalledTimes(3);
  expect(mockUpload.mock.calls[0][0]).toBe('u1/f1/0-syllabus.pdf');
  expect(mockUpload.mock.calls[1][2]).toMatchObject({ contentType: 'image/jpeg' });
  expect(mockUpdate).toHaveBeenCalledWith({ storage_path: 'u1/f1/0-syllabus.pdf', page_paths: ['u1/f1/1-page.jpg', 'u1/f1/2-page.jpg'] }, 'f1');
});

test('a PDF that fails to render still uploads as a PDF', async () => {
  await addUpload({ kind: 'files', files: [pdf] });
  expect(mockUpload).toHaveBeenCalledTimes(1);
  expect(mockUpdate).toHaveBeenCalledWith({ storage_path: 'u1/f1/0-syllabus.pdf', page_paths: [] }, 'f1');
});

test('a place chosen before uploading is saved with the file, before the scan', async () => {
  await addUpload({ kind: 'text', text: 'Week 3 reading' }, { class_id: 'c1', folder: 'Readings' });
  expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({ class_id: 'c1', folder: 'Readings', sorted_by: 'student' }));
});

test('left to Semly, nothing about the place is sent', async () => {
  await addUpload({ kind: 'text', text: 'Week 3 reading' });
  expect(mockInsert.mock.calls[0][0]).not.toHaveProperty('sorted_by');
});
