import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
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
};

export const dueOn = (i: ItemRow) => (i.due_at ? i.due_at.slice(0, 10) : null);

export function useSemester(): Semester {
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [items, setItems] = useState<ItemRow[]>([]);
  const [terms, setTerms] = useState<TermRow[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);

  const refresh = useCallback(async () => {
    const [c, i, t, sg] = await Promise.all([
      supabase.from('classes').select('id, code, name, grade_target, meeting_info, professor, term_id').order('code'),
      supabase.from('items').select('id, class_id, title, type, due_at, week, weight, needs_confirmation, status').order('due_at', { nullsFirst: false }),
      supabase.from('terms').select('id, name, starts_on, ends_on'),
      supabase.from('suggestions').select('id, item_id, field, old_value, new_value, source_file_id').eq('status', 'pending'),
    ]);
    setSuggestions((sg.data as Suggestion[]) ?? []);
    setClasses((c.data as ClassRow[]) ?? []);
    setItems((i.data as ItemRow[]) ?? []);
    setTerms((t.data as TermRow[]) ?? []);
    setLoading(false);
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
    };
  }, [loading, classes, items, terms, suggestions, refresh]);
}
