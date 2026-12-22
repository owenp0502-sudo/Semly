import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { readCache, writeCache } from '@/lib/screenCache';
import { supabase } from '@/lib/supabase';
import type { VaultClass, VaultFile } from './model';

export * from './model';

const FILE_COLS = 'id, title, class_id, suggested_class_id, folder, doc_type, topics, status, created_at, storage_path, page_paths, mime, file_date, sorted_by';

type Data = { classes: VaultClass[]; files: VaultFile[] };

export function useVault() {
  const cached = readCache<Data>('vault');
  const [loading, setLoading] = useState(!cached);
  const [{ classes, files }, setData] = useState<Data>(cached ?? { classes: [], files: [] });

  const refresh = useCallback(async () => {
    const [c, f] = await Promise.all([
      supabase.from('classes').select('id, code, name').order('code'),
      supabase.from('files').select(FILE_COLS).order('created_at', { ascending: false }),
    ]);
    if (!c.error && !f.error) {
      const next = { classes: (c.data as VaultClass[]) ?? [], files: (f.data as VaultFile[]) ?? [] };
      writeCache('vault', next);
      setData(next);
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  return { loading, classes, files, refresh };
}
