import { sourceKind } from '../sourceKind';

test('photos and rendered PDFs show as images; other PDFs as PDFs; the rest as text', () => {
  expect(sourceKind({ mime: 'image/heic', page_paths: ['u/f/1-a.heic'], storage_path: 'u/f/1-a.heic' })).toBe('images');
  expect(sourceKind({ mime: 'application/pdf', page_paths: ['u/f/1-page.jpg'], storage_path: 'u/f/0-a.pdf' })).toBe('images');
  expect(sourceKind({ mime: 'application/pdf', page_paths: [], storage_path: 'u/f/0-a.pdf' })).toBe('pdf');
  expect(sourceKind({ mime: 'application/pdf', page_paths: ['u/f/1-a.pdf'], storage_path: 'u/f/1-a.pdf' })).toBe('pdf');
  expect(sourceKind({ mime: 'text/plain', page_paths: null, storage_path: null })).toBe('text');
});
