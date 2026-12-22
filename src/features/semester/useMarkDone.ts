import { useCallback } from 'react';
import { useSnack } from '@/ui/Snack';
import type { ItemRow, Semester } from './useSemester';

/** Checks a deadline off with an undo, and says so if it didn’t save. */
export function useMarkDone(setDone: Semester['setDone']) {
  const snack = useSnack();
  return useCallback(
    async (item: ItemRow, done: boolean) => {
      if (done) snack(`${item.title} is done.`, { label: 'Undo', onPress: () => void setDone(item.id, false) });
      if (!(await setDone(item.id, done))) snack('That didn’t save. Try again.');
    },
    [snack, setDone],
  );
}
