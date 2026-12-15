import type { AddOutcome } from './upload';

export type Message = { title: string; body: string; retry: boolean };

export function messageFor(r: AddOutcome): Message {
  if (r === 'too_big') return { title: 'That file is over 20 MB', body: 'Try a smaller file, or a few photos instead.', retry: false };
  if (r === 'unsupported') return { title: 'Semly can read photos, PDFs, Word files and text', body: 'Save it as one of those and add it again.', retry: false };
  switch (r.status) {
    case 'ready':
      return { title: 'Your semester is ready', body: `Found ${r.itemCount} deadlines.`, retry: false };
    case 'not_syllabus':
      return { title: 'Saved to your vault', body: 'This doesn’t look like a syllabus, so it’s filed in Unsorted for now.', retry: false };
    case 'failed':
      if (r.reason === 'no_api_key')
        return { title: 'Semly’s scanner isn’t switched on yet', body: 'The AI key hasn’t been added. Your file is saved and will scan once it is.', retry: true };
      if (r.reason === 'unreadable') return { title: 'We couldn’t read that file', body: 'Try a clearer photo, or a PDF.', retry: true };
      return { title: 'The scan didn’t finish', body: 'Your file is saved. Try again in a minute.', retry: true };
  }
}
