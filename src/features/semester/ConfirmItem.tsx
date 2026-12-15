import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { parseDate } from '../../../supabase/functions/_shared/syllabus';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';
import type { ClassRow, ItemRow } from './useSemester';

/** A date the syllabus didn’t pin down. The student types the real date and confirms it. */
export function ConfirmItem({ item, cls, onSaved, first }: { item: ItemRow; cls?: ClassRow; onSaved: () => void; first?: boolean }) {
  const [value, setValue] = useState(item.due_at?.slice(0, 10) ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = !!parseDate(value.trim());

  async function save() {
    setSaving(true);
    setError(null);
    const { error } = await supabase.from('items').update({ due_at: `${value.trim()}T12:00:00Z`, needs_confirmation: false }).eq('id', item.id);
    setSaving(false);
    if (error) setError('That didn’t save. Check your connection and try again.');
    else onSaved();
  }

  return (
    <View style={{ padding: 18, gap: 10, borderTopWidth: first ? 0 : 1, borderTopColor: '#ECECEA' }}>
      <View style={{ gap: 2 }}>
        <Text style={{ fontSize: 15, fontFamily: font.semibold }}>{item.title}</Text>
        <Text variant="sub">
          {cls?.code ?? cls?.name}
          {item.week ? `, syllabus says week ${item.week}` : item.due_at ? ', date marked as tentative' : ', no date in the syllabus'}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <TextInput
          accessibilityLabel={`Due date for ${item.title}`}
          value={value}
          onChangeText={setValue}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.ash}
          style={{ flex: 1, minHeight: 46, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.chip, fontSize: 15, fontFamily: font.medium, color: colors.ink }}
        />
        <Button label={saving ? 'Saving…' : 'Confirm'} disabled={!valid || saving} onPress={save} style={{ minHeight: 46, paddingHorizontal: 16 }} />
      </View>
      {error ? <Text accessibilityRole="alert" style={{ fontFamily: font.semibold }}>{error}</Text> : null}
    </View>
  );
}
