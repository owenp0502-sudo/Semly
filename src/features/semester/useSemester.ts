import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { readCache, writeCache } from '@/lib/screenCache';
import { supabase } from '@/lib/supabase';
import type { Suggestion } from './Suggestions';
import { buildRuler, heaviestWeek, termRange, todayIso, weekOf, type Range, type RulerWeek } from './weeks';

export type ClassRow = {
  id: string;
  code: string | null;
  name: string;
  grade_target: string | null;
  meeting_info: string | null;
  professor: { name?: string | null; email?: string | null; office?: string | null; officeHours?: string | null } | null;
  term_id: string | null;
};
export type ItemRow = {
  id: string;
  class_id: string;
  title: string;
  type: string | null;
  due_at: string | null;
  week: number | null;
  weight: number | null;
  needs_confirmation: boolean;
  status: 'open' | 'done';
};
type TermRow = { id: string; name: string; starts_on: string | null; ends_on: string | null };

export type Semester = {
  loading: boolean;
  termName: string | null;
  classes: ClassRow[];
  items: ItemRow[];
  suggestions: Suggestion[];
  range: Range | null;
  ruler: RulerWeek[];
  heaviest: number | null;
  currentWeek: number | null;
  today: string;
  classById: (id: string) => ClassRow | undefined;
  refresh: () => Promise<void>;
  /** Checks a deadline off, or puts it back. False when it didn’t save. */
  setDone: (id: string, done: boolean) => Promise<boolean>;
};

type Data = { classes: ClassRow[]; items: ItemRow[]; terms: TermRow[]; suggestions: Suggestion[] };
const EMPTY: Data = { classes: [], items: [], terms: [], suggestions: [] };

export const dueOn = (i: ItemRow) => (i.due_at ? i.due_at.slice(0, 10) : null);

export function useSemester(): Semester {
  const cached = readCache<Data>('semester');
  const [loading, setLoading] = useState(!cached);
  const [data, setData] = useState<Data>(cached ?? EMPTY);
  const { classes, items, terms, suggestions } = data;

  const refresh = useCallback(async () => {
    const [c, i, t, sg] = await Promise.all([
      supabase.from('classes').select('id, code, name, grade_target, meeting_info, professor, term_id').order('code'),
      supabase.from('items').select('id, class_id, title, type, due_at, week, weight, needs_confirmation, status').order('due_at', { nullsFirst: false }),
      supabase.from('terms').select('id, name, starts_on, ends_on'),
      supabase.from('suggestions').select('id, item_id, field, old_value, new_value, source_file_id').eq('status', 'pending'),
    ]);
    if (!c.error && !i.error) {
      const next: Data = {
        classes: (c.data as ClassRow[]) ?? [], items: (i.data as ItemRow[]) ?? [],
        terms: (t.data as TermRow[]) ?? [], suggestions: (sg.data as Suggestion[]) ?? [],
      };
      writeCache('semester', next);
      setData(next);
    }
    setLoading(false);
  }, []);

  const setDone = useCallback(async (id: string, done: boolean) => {
    const put = (status: ItemRow['status']) =>
      setData((d) => {
        const next = { ...d, items: d.items.map((x) => (x.id === id ? { ...x, status } : x)) };
        writeCache('semester', next);
        return next;
      });
    put(done ? 'done' : 'open');
    const { error } = await supabase.from('items').update({ status: done ? 'done' : 'open' }).eq('id', id);
    if (error) put(done ? 'open' : 'done');
    return !error;
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  return useMemo(() => {
    const today = todayIso();
    const starts = terms.map((t) => t.starts_on).filter(Boolean) as string[];
    const ends = terms.map((t) => t.ends_on).filter(Boolean) as string[];
    const dates = items.map(dueOn).filter(Boolean) as string[];
    const range = termRange(starts.sort()[0] ?? null, ends.sort().reverse()[0] ?? null, dates);
    const ruler = range ? buildRuler(items.map((i) => ({ dueOn: dueOn(i), weight: i.weight })), range, today) : [];
    const currentWeek = range ? weekOf(today, range.start) : null;
    const map = new Map(classes.map((c) => [c.id, c]));
    return {
      loading,
      termName: terms[0]?.name ?? null,
      classes,
      items,
      suggestions,
      range,
      ruler,
      heaviest: heaviestWeek(ruler),
      currentWeek: currentWeek && currentWeek >= 1 && currentWeek <= ruler.length ? currentWeek : null,
      today,
      classById: (id: string) => map.get(id),
      refresh,
      setDone,
    };
  }, [loading, classes, items, terms, suggestions, refresh, setDone]);
}
