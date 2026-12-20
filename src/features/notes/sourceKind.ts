/** How a file's pages can be shown: as images (photos, or PDF pages rendered at upload), as a PDF, or as text. */
export function sourceKind(f: { mime: string | null; page_paths: string[] | null; storage_path: string | null }): 'images' | 'pdf' | 'text' {
  if (f.mime?.startsWith('image/')) return 'images';
  if (f.page_paths?.length && f.page_paths.every((p) => /\.jpe?g$/i.test(p))) return 'images';
  if (f.mime === 'application/pdf') return 'pdf';
  return 'text';
}
