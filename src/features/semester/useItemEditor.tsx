import { useState } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { success } from '@/ui/haptics';
import { useSnack } from '@/ui/Snack';
import type { Change } from '../../../supabase/functions/_shared/adjust';
import { AdjustSheet } from './AdjustSheet';
import { DaySheet } from './DaySheet';
import { fmtDay } from './format';
import { addItem, applyChanges, removeItem, restoreItem, saveItem, type ItemDraft } from './itemActions';
import { ItemSheet } from './ItemSheet';
import { dueOn, type ClassRow, type ItemRow } from './useSemester';

type Open = { kind: 'day'; day: string } | { kind: 'edit'; item: ItemRow } | { kind: 'new'; day: string | null } | { kind: 'news' } | null;
type Input = { items: ItemRow[]; classes: ClassRow[]; classById: (id: string) => ClassRow | undefined; onDone: (i: ItemRow, done: boolean) => void; refresh: () => Promise<void> };

/** Changing deadlines, the same everywhere: pick a day, edit one, add one, or let Sem read what changed. Every step can be undone. */
export function useItemEditor({ items, classes, classById, onDone, refresh }: Input) {
  const [open, setOpen] = useState<Open>(null);
  const [saving, setSaving] = useState(false);
  const { userId } = useAuth();
  const snack = useSnack();
  const close = () => setOpen(null);

  async function done(ok: boolean, said: string, undo: () => Promise<boolean>) {
    setSaving(false);
    if (!ok) return snack('That didn’t save. Check your connection and try again.');
    success();
    close();
    snack(said, { label: 'Undo', onPress: async () => { if (!(await undo())) snack('Couldn’t undo that.'); refresh(); } });
    refresh();
  }

  async function save(d: ItemDraft) {
    setSaving(true);
    if (open?.kind === 'edit') {
      const was = open.item;
      const moved = d.due && d.due !== dueOn(was);
      return done(await saveItem(was.id, d), moved ? `${d.title.trim()} is now ${fmtDay(d.due!)}.` : `${d.title.trim()} is saved.`, () => restoreItem(userId!, was));
    }
    const id = await addItem(userId!, d);
    return done(!!id, `${d.title.trim()} is added.`, () => removeItem(id!));
  }

  async function remove(was: ItemRow) {
    setSaving(true);
    return done(await removeItem(was.id), `${was.title} is deleted.`, () => restoreItem(userId!, was));
  }

  async function apply(changes: Change[]) {
    const { failed, undo } = await applyChanges(userId!, changes, items);
    const n = changes.length - failed;
    const c = changes[0];
    if (n === 1 && changes.length === 1 && c.kind === 'move') return done(true, `${c.title} is now ${fmtDay(c.to!)}.`, undo);
    return done(n > 0, `${n} ${n === 1 ? 'change' : 'changes'} made.${failed ? ` ${failed} didn’t save.` : ''}`, undo);
  }

  const onDay = open?.kind === 'day' ? items.filter((i) => dueOn(i) === open.day) : [];
  const sheet =
    open?.kind === 'day' ? <DaySheet day={open.day} items={onDay} classById={classById} onDone={onDone} onEdit={(item) => setOpen({ kind: 'edit', item })} onAdd={() => setOpen({ kind: 'new', day: open.day })} onClose={close} />
    : open?.kind === 'edit' ? <ItemSheet key={open.item.id} item={open.item} classes={classes} saving={saving} onSave={save} onDelete={() => remove(open.item)} onClose={close} />
    : open?.kind === 'new' ? <ItemSheet key="new" item={null} day={open.day} classes={classes} saving={saving} onSave={save} onClose={close} />
    : open?.kind === 'news' ? <AdjustSheet classById={classById} onApply={apply} onClose={close} />
    : null;

  return {
    sheet,
    day: (day: string) => setOpen({ kind: 'day', day }),
    edit: (item: ItemRow) => setOpen({ kind: 'edit', item }),
    add: () => setOpen({ kind: 'new', day: null }),
    news: () => setOpen({ kind: 'news' }),
  };
}
