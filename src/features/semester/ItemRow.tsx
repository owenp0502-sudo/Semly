import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { success, tap } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { Text } from '@/ui/Text';
import { fmtDay } from './format';
import { dueOn, type ClassRow, type ItemRow as Item } from './useSemester';

type Props = { item: Item; cls?: ClassRow; first?: boolean; /** false on the class's own page */ link?: boolean; onDone?: (item: Item, done: boolean) => void; /** Opens the editor instead of the class */ onOpen?: (item: Item) => void; /** Leaves the date out where the page already says it */ hideDate?: boolean };

/** One deadline: a check to mark it done, the date, title and class, and its weight (black at 10% or more). */
export function ItemRow({ item, cls, first, link = true, onDone, onOpen, hideDate }: Props) {
  const d = dueOn(item);
  const done = item.status === 'done';
  const big = (item.weight ?? 0) >= 10 && !done;
  const [dow, rest] = d ? fmtDay(d).split(', ') : ['', ''];
  const label = `${item.title}, ${cls?.code ?? cls?.name ?? ''}, ${d ? fmtDay(d) : 'date to confirm'}`;
  const body = (
    <>
      {hideDate ? null : <View style={{ width: 40, alignItems: 'center', opacity: done ? 0.45 : 1 }}>
        {d ? (
          <>
            <Text style={{ fontSize: 11, color: colors.ash }}>{dow}</Text>
            <Text numeric style={{ fontSize: 20, fontFamily: font.bold, letterSpacing: -0.6 }}>{rest.split(' ')[1]}</Text>
            <Text style={{ fontSize: 11, color: colors.ash }}>{rest.split(' ')[0]}</Text>
          </>
        ) : (
          <Text style={{ fontSize: 11, color: colors.ash, textAlign: 'center' }}>{item.week ? `Week ${item.week}` : 'No date'}</Text>
        )}
      </View>}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={{ fontSize: 15, lineHeight: 20, fontFamily: big ? font.bold : font.semibold, color: done ? colors.ash : colors.ink, textDecorationLine: done ? 'line-through' : 'none' }} numberOfLines={2}>{item.title}</Text>
        {link ? <Text variant="sub">{cls?.code ?? cls?.name ?? ''}</Text> : null}
      </View>
      {item.weight !== null ? (
        <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: big ? colors.ink : colors.chip }}>
          <Text numeric style={{ fontSize: 12, fontFamily: font.bold, color: big ? colors.inkText : done ? colors.ash : colors.ink }}>{item.weight}%</Text>
        </View>
      ) : null}
    </>
  );
  const row = { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingRight: 18, minHeight: 60, paddingLeft: onDone ? 0 : 18 } as const;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: first ? 0 : 1, borderTopColor: '#ECECEA' }}>
      {onDone ? (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={`Done: ${item.title}`}
          accessibilityState={{ checked: done }}
          onPress={() => {
            if (done) tap();
            else success();
            onDone(item, !done);
          }}
          style={{ width: 54, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}
        >
          <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: done ? colors.ink : '#9C9C99', backgroundColor: done ? colors.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            {done ? <Icon name="check" size={13} strokeWidth={3} color={colors.inkText} /> : null}
          </View>
        </Pressable>
      ) : null}
      {link || onOpen ? (
        <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => (onOpen ? onOpen(item) : cls && router.push(`/class/${cls.id}`))} style={row}>{body}</Pressable>
      ) : (
        <View style={row}>{body}</View>
      )}
    </View>
  );
}
