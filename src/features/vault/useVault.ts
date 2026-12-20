import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { VaultClass, VaultFile } from './model';

export * from './model';

const FILE_COLS = 'id, title, class_id, suggested_class_id, folder, doc_type, topics, status, created_at, storage_path, page_paths, mime, file_date';

export function useVault() {
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<VaultClass[]>([]);
  const [files, setFiles] = useState<VaultFile[]>([]);

  const refresh = useCallback(async () => {
    const [c, f] = await Promise.all([
      supabase.from('classes').select('id, code, name').order('code'),
      supabase.from('files').select(FILE_COLS).order('created_at', { ascending: false }),
    ]);
    setClasses((c.data as VaultClass[]) ?? []);
    setFiles((f.data as VaultFile[]) ?? []);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  return { loading, classes, files, refresh };
}
