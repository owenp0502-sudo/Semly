import { supabase } from '@/lib/supabase';
import { folderFor, type DocType } from '../../../supabase/functions/_shared/material';

export async function renameFile(id: string, title: string) {
  return supabase.from('files').update({ title: title.trim() }).eq('id', id);
}

export async function moveFile(id: string, classId: string | null, folder: string) {
  return supabase.from('files').update({ class_id: classId, folder: classId ? folder : 'unsorted', suggested_class_id: null }).eq('id', id);
}

export async function acceptClass(id: string, classId: string, docType: string | null) {
  return moveFile(id, classId, folderFor((docType ?? 'other') as DocType, true));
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
