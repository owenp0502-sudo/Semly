import { View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';
import { fmtDay } from './format';
import { ItemRow } from './ItemRow';
import type { ClassRow, ItemRow as Item } from './useSemester';

/** The picked day: what's on it, each tappable to change, and a way to add more. */
export function DayPanel({ day, items, classById, onDone, onEdit, onAdd }: { day: string; items: Item[]; classById: (id: string) => ClassRow | undefined; onDone: (i: Item, done: boolean) => void; onEdit: (i: Item) => void; onAdd: () => void }) {
  return (
    <View accessibilityLiveRegion="polite" style={{ backgroundColor: colors.surface, borderRadius: 28, overflow: 'hidden' }}>
      <View style={{ paddingHorizontal: 18, paddingTop: 18, paddingBottom: items.length ? 8 : 14, gap: 2 }}>
        <Text style={{ fontSize: 22, lineHeight: 27, fontFamily: font.bold, letterSpacing: -0.7 }}>{fmtDay(day)}</Text>
        <Text variant="sub" style={{ fontSize: 14 }}>{items.length ? 'Tap one to change it' : 'Nothing on this day'}</Text>
      </View>
      {items.map((i) => <ItemRow key={i.id} item={i} cls={classById(i.class_id)} hideDate onDone={onDone} onOpen={onEdit} />)}
      <View style={{ padding: 14 }}><Button label="Add a deadline here" variant="secondary" onPress={onAdd} style={{ minHeight: 46 }} /></View>
    </View>
  );
}
