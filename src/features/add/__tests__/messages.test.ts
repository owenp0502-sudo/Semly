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
  expect(messageFor({ status: 'not_syllabus' })).toMatchObject({ title: 'Saved to your vault', body: 'This doesn’t look like a syllabus, so it’s filed in Unsorted for now.', retry: false });
});
