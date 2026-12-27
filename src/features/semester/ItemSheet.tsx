import { useState } from 'react';
import { View } from 'react-native';
import { parseDate } from '../../../supabase/functions/_shared/syllabus';
import { Button } from '@/ui/Button';
import { DateField } from '@/ui/DateField';
import { Choice, Choices, Field, Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import { fmtDay } from './format';
import type { ItemDraft } from './itemActions';
import { dueOn, type ClassRow, type ItemRow } from './useSemester';

export const TYPES = [
  { key: 'exam', label: 'Exam' }, { key: 'quiz', label: 'Quiz' }, { key: 'paper', label: 'Paper' }, { key: 'project', label: 'Project' },
  { key: 'assignment', label: 'Assignment' }, { key: 'reading', label: 'Reading' }, { key: 'other', label: 'Other' },
];

type Props = {
  /** The deadline being changed, or null to add one. */
  item: ItemRow | null;
  /** The day it starts on when adding. */
  day?: string | null;
  classes: ClassRow[];
  saving?: boolean;
  onSave: (d: ItemDraft) => void;
  onDelete?: () => void;
  onClose: () => void;
};

/** Everything about one deadline, editable. */
export function ItemSheet({ item, day, classes, saving, onSave, onDelete, onClose }: Props) {
  const [title, setTitle] = useState(item?.title ?? '');
  const [type, setType] = useState(item?.type ?? 'assignment');
  const [due, setDue] = useState(item ? dueOn(item) ?? '' : day ?? '');
  const [weight, setWeight] = useState(item?.weight != null ? String(item.weight) : '');
  const [cls, setCls] = useState(item?.class_id ?? (classes.length === 1 ? classes[0].id : ''));

  const w = weight.trim().replace('%', '');
  const weightOk = !w || (/^\d+(\.\d+)?$/.test(w) && Number(w) <= 100);
  const dateOk = !due.trim() || !!parseDate(due.trim());
  const ok = !!title.trim() && !!cls && weightOk && dateOk && !saving;
  const old = item ? dueOn(item) : null;

  return (
    <Sheet
      title={item ? 'Change this deadline' : 'Add a deadline'}
      onClose={onClose}
      footer={<Button label={saving ? 'Saving…' : item ? 'Save' : 'Add it'} disabled={!ok} onPress={() => onSave({ class_id: cls, title, type, due: due.trim() || null, weight: w ? Number(w) : null })} />}
    >
      <Field label="Name" value={title} onChangeText={setTitle} maxLength={120} placeholder="Midterm, Essay 2, Quiz 4…" autoFocus={!item} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1.5, minWidth: 0, gap: 8 }}>
          <Text variant="label">Date</Text>
          <View style={{ flexDirection: 'row' }}><DateField label="Date" value={due} onChange={setDue} /></View>
          {old && due !== old && dateOk && due ? <Text variant="sub">Was {fmtDay(old)}</Text> : null}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Field label="% of grade" value={weight} onChangeText={setWeight} inputMode="decimal" maxLength={6} placeholder="None" />
        </View>
      </View>
      {weightOk ? null : <Text accessibilityRole="alert" variant="sub">Use a number from 0 to 100.</Text>}
      <Choices label="Kind">{TYPES.map((t) => <Choice key={t.key} label={t.label} on={type === t.key} onPress={() => setType(t.key)} />)}</Choices>
      {classes.length > 1 ? <Choices label="Class">{classes.map((c) => <Choice key={c.id} label={c.code ?? c.name} on={cls === c.id} onPress={() => setCls(c.id)} />)}</Choices> : null}
      {onDelete ? <Button label="Delete this deadline" variant="ghost" onPress={onDelete} style={{ minHeight: 44 }} /> : null}
    </Sheet>
  );
}
