import { supabase } from '@/lib/supabase';
import { folderFor, kindIn, type DocType } from '../../../supabase/functions/_shared/material';

export async function renameFile(id: string, title: string) {
  return supabase.from('files').update({ title: title.trim() }).eq('id', id);
}

type Movable = { id: string; doc_type: string | null };
export type Placement = { class_id: string | null; folder: string; suggested_class_id: string | null; doc_type: string | null; sorted_by: 'semly' | 'student' };

/** Stores a file where the student says. Scans leave it there from then on. */
export async function moveFile(file: Movable, classId: string | null, folder: string) {
  const to = classId ? folder : 'unsorted';
  return supabase.from('files').update({ class_id: classId, folder: to, suggested_class_id: null, doc_type: kindIn(to, file.doc_type), sorted_by: 'student' }).eq('id', file.id);
}

/** Puts a file back exactly where it was. */
export async function putBack(id: string, was: Placement) {
  const { class_id, folder, suggested_class_id, doc_type, sorted_by } = was;
  return supabase.from('files').update({ class_id, folder, suggested_class_id, doc_type, sorted_by }).eq('id', id);
}

export async function acceptClass(file: Movable, classId: string) {
  return moveFile(file, classId, folderFor((file.doc_type ?? 'other') as DocType, true));
}

/** Removes every stored page, then the row. The row goes even if storage cleanup fails. */
export async function deleteFile(file: { id: string; storage_path: string | null; page_paths: string[] }): Promise<'deleted' | 'deleted_storage_failed'> {
  // A PDF has its original plus page images, so both lists count
  const paths = [...new Set([...(file.page_paths ?? []), ...(file.storage_path ? [file.storage_path] : [])])];
  let storageFailed = false;
  if (paths.length) {
    try {
      const { error } = await supabase.storage.from('vault').remove(paths);
      storageFailed = !!error;
    } catch {
      storageFailed = true;
    }
  }
  await supabase.from('files').delete().eq('id', file.id);
  return storageFailed ? 'deleted_storage_failed' : 'deleted';
}
