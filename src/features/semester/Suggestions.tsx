import { View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';
import { fmtDay } from './format';
import type { ItemRow } from './useSemester';

export type Suggestion = { id: string; item_id: string; field: string; old_value: string | null; new_value: string; source_file_id: string | null };

/** Date moves spotted in uploads. Nothing changes until the student taps Update. */
export function Suggestions({ items, suggestions, onDone }: { items: ItemRow[]; suggestions: Suggestion[]; onDone: () => void }) {
  const byId = new Map(items.map((i) => [i.id, i]));
  const shown = suggestions.filter((s) => s.field === 'due_at' && byId.has(s.item_id));
  if (!shown.length) return null;

  async function accept(s: Suggestion) {
    await supabase.from('items').update({ due_at: `${s.new_value}T12:00:00Z`, needs_confirmation: false, source_file_id: null }).eq('id', s.item_id);
    await supabase.from('suggestions').update({ status: 'accepted' }).eq('id', s.id);
    onDone();
  }
  async function dismiss(s: Suggestion) {
    await supabase.from('suggestions').update({ status: 'dismissed' }).eq('id', s.id);
    onDone();
  }

  return (
    <View style={{ gap: 10 }}>
      {shown.map((s) => {
        const item = byId.get(s.item_id)!;
        return (
          <View key={s.id} style={{ borderWidth: 1.5, borderColor: colors.ink, borderRadius: 22, padding: 18, gap: 12 }}>
            <View style={{ gap: 4 }}>
              <Text style={{ fontSize: 17, fontFamily: font.semibold, letterSpacing: -0.3 }}>{item.title} moved to {fmtDay(s.new_value)}?</Text>
              <Text variant="sub">{s.old_value ? `It was ${fmtDay(s.old_value)}. ` : ''}Spotted in something you added.</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Update" onPress={() => accept(s)} style={{ flex: 1, minHeight: 46 }} />
              <Button label="Dismiss" variant="secondary" onPress={() => dismiss(s)} style={{ flex: 1, minHeight: 46 }} />
            </View>
          </View>
        );
      })}
    </View>
  );
}
