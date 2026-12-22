import { messageFor } from '../messages';

test('exact copy for each outcome', () => {
  expect(messageFor({ status: 'failed', reason: 'no_api_key' })).toEqual({
    title: 'Semly’s scanner isn’t switched on yet',
    body: 'The AI key hasn’t been added. Your file is saved and will scan once it is.',
    retry: true,
  });
  expect(messageFor({ status: 'failed', reason: 'unreadable' })).toMatchObject({ title: 'We couldn’t read that file', body: 'Try a clearer photo, or a PDF.', retry: true });
  expect(messageFor({ status: 'failed', reason: 'ai_error' })).toMatchObject({ title: 'The scan didn’t finish', body: 'Your file is saved. Try again in a minute.', retry: true });
  expect(messageFor('too_big')).toMatchObject({ title: 'That file is over 20 MB', retry: false });
  expect(messageFor('unsupported')).toMatchObject({ title: 'Semly can read photos, PDFs, Word files and text', retry: false });
});

test('filed uploads', () => {
  const base = { status: 'filed' as const, classId: null, suggestedClassId: null, folder: 'unsorted', title: 'Lecture 7', suggestions: 0 };
  expect(messageFor(base)).toEqual({ title: 'Saved to Unsorted', body: 'Semly couldn’t tell which class this is for. Pick one below, or later in your vault.', retry: false });
  expect(messageFor({ ...base, classId: 'c1', folder: 'lectures' })).toEqual({ title: 'Filed in Lectures', body: 'Lecture 7', retry: false });
  expect(messageFor({ ...base, classId: 'c1', folder: 'notes', suggestions: 1 })).toEqual({ title: 'Filed in Notes', body: 'Lecture 7. It also mentions a date change for you to check.', retry: false });
});
