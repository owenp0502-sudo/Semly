export type VaultClass = { id: string; code: string | null; name: string };
export type VaultFile = {
  id: string;
  title: string;
  class_id: string | null;
  suggested_class_id: string | null;
  folder: 'syllabus' | 'lectures' | 'notes' | 'assignments' | 'unsorted';
  doc_type: string | null;
  topics: string[];
  status: 'processing' | 'ready' | 'failed';
  created_at: string;
  storage_path: string | null;
  page_paths: string[];
  mime: string | null;
  file_date: string | null;
};

export const FOLDERS = [
  { key: 'syllabus', label: 'Syllabus' },
  { key: 'lectures', label: 'Lectures' },
  { key: 'notes', label: 'Notes' },
  { key: 'assignments', label: 'Assignments' },
] as const;

export function filterFiles(files: VaultFile[], classes: VaultClass[], query: string): VaultFile[] {
  const q = query.trim().toLowerCase();
  if (!q) return files;
  const byId = new Map(classes.map((c) => [c.id, c]));
  return files.filter((f) => {
    const c = f.class_id ? byId.get(f.class_id) : undefined;
    return [f.title, ...f.topics, c?.code ?? '', c?.name ?? ''].some((s) => s.toLowerCase().includes(q));
  });
}

