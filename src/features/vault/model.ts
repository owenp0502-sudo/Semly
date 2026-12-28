export type VaultClass = { id: string; code: string | null; name: string };
export type VaultFile = {
  id: string;
  title: string;
  class_id: string | null;
  suggested_class_id: string | null;
  /** A built-in folder key, 'unsorted', or a name the student made up. */
  folder: string;
  sorted_by: 'semly' | 'student';
  doc_type: string | null;
  topics: string[];
  status: 'processing' | 'ready' | 'failed';
  created_at: string;
  storage_path: string | null;
  page_paths: string[];
  mime: string | null;
  file_date: string | null;
};

const STUCK_MS = 4 * 60_000;
/** Failed, or left "reading" longer than any scan can run (a closed laptop, a dropped connection). Either way it can be tried again. */
export const isStuck = (f: { status: string; created_at: string }, now = Date.now()) => f.status === 'failed' || (f.status === 'processing' && now - Date.parse(f.created_at) > STUCK_MS);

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

export const classLabel = (c?: { code: string | null; name: string }) => (c ? c.code ?? c.name : '');

export const folderLabel = (key: string) => FOLDERS.find((f) => f.key === key)?.label ?? (key === 'unsorted' ? 'No folder yet' : key);

/** Folders the student made, by name. */
export function ownFolders(files: { folder: string }[]): string[] {
  const built = new Set<string>([...FOLDERS.map((f) => f.key), 'unsorted']);
  return [...new Set(files.map((f) => f.folder).filter((k) => !built.has(k)))].sort((a, b) => a.localeCompare(b));
}

export const MAX_FOLDER = 40;

/** Turns a typed name into a folder: an existing one when it matches, null when it can't be used. */
export function toFolder(typed: string, own: string[]): string | null {
  const name = typed.trim().replace(/\s+/g, ' ').slice(0, MAX_FOLDER).trim();
  const low = name.toLowerCase();
  if (!name || low === 'unsorted') return null;
  const built = FOLDERS.find((f) => f.key === low || f.label.toLowerCase() === low);
  return built?.key ?? own.find((o) => o.toLowerCase() === low) ?? name;
}

/** "PLS 2010, Lectures", or "Unsorted". */
export function whereLabel(place: { class_id: string | null; folder: string }, classes: VaultClass[]): string {
  const c = classes.find((x) => x.id === place.class_id);
  if (!c) return 'Unsorted';
  return place.folder === 'unsorted' ? classLabel(c) : `${classLabel(c)}, ${folderLabel(place.folder)}`;
}
