import { View } from 'react-native';
import { colors } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import { fmtDay } from './format';
import { ItemRow } from './ItemRow';
import type { ClassRow, ItemRow as Item } from './useSemester';

/** One day from the calendar: what's on it, each tappable to change, and a way to add more. */
export function DaySheet({ day, items, classById, onDone, onEdit, onAdd, onClose }: { day: string; items: Item[]; classById: (id: string) => ClassRow | undefined; onDone: (i: Item, done: boolean) => void; onEdit: (i: Item) => void; onAdd: () => void; onClose: () => void }) {
  return (
    <Sheet title={fmtDay(day)} sub={items.length ? 'Tap one to change it.' : undefined} onClose={onClose} footer={<Button label="Add a deadline" variant={items.length ? 'secondary' : 'primary'} onPress={onAdd} />}>
      {items.length ? (
        <View style={{ backgroundColor: colors.paper, borderRadius: 22, overflow: 'hidden' }}>
          {items.map((i, k) => <ItemRow key={i.id} item={i} cls={classById(i.class_id)} first={k === 0} hideDate onDone={onDone} onOpen={onEdit} />)}
        </View>
      ) : (
        <Text variant="sub" style={{ fontSize: 15 }}>Nothing on this day.</Text>
      )}
    </Sheet>
  );
}
