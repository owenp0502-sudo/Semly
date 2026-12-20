import { Platform } from 'react-native';

const LONG_SIDE = 1600;

/**
 * Web only: turns the first pages of a PDF into JPEGs so slides can be cropped and thumbnailed.
 * Returns [] on native or on any failure; the PDF itself is always uploaded.
 */
export async function renderPdfPages(uri: string, maxPages = 40): Promise<Blob[]> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return [];
  try {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    const data = await (await fetch(uri)).arrayBuffer();
    const doc = await pdfjs.getDocument({ data }).promise;
    const out: Blob[] = [];
    for (let i = 1; i <= Math.min(doc.numPages, maxPages); i++) {
      const page = await doc.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: LONG_SIDE / Math.max(base.width, base.height) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport }).promise;
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
      if (blob) out.push(blob);
    }
    return out;
  } catch {
    return [];
  }
}
