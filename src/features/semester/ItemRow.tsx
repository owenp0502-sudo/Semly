import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { Text } from '@/ui/Text';
import { fmtDay } from './format';
import { dueOn, type ClassRow, type ItemRow as Item } from './useSemester';

/** One deadline row: date block, title and class, weight chip (black when it’s 10% or more). */
export function ItemRow({ item, cls, first }: { item: Item; cls?: ClassRow; first?: boolean }) {
  const d = dueOn(item);
  const big = (item.weight ?? 0) >= 10;
  const [dow, rest] = d ? fmtDay(d).split(', ') : ['', ''];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${cls?.code ?? cls?.name ?? ''}, ${d ? fmtDay(d) : 'date to confirm'}`}
      onPress={() => cls && router.push(`/class/${cls.id}`)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 18, borderTopWidth: first ? 0 : 1, borderTopColor: '#ECECEA' }}
    >
      <View style={{ width: 44, alignItems: 'center' }}>
        {d ? (
          <>
            <Text style={{ fontSize: 11, color: colors.ash }}>{dow}</Text>
            <Text numeric style={{ fontSize: 20, fontFamily: font.bold, letterSpacing: -0.6 }}>{rest.split(' ')[1]}</Text>
          </>
        ) : (
          <Text style={{ fontSize: 11, color: colors.ash, textAlign: 'center' }}>{item.week ? `Week ${item.week}` : 'No date'}</Text>
        )}
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={{ fontSize: 15, fontFamily: big ? font.bold : font.semibold }} numberOfLines={2}>{item.title}</Text>
        <Text variant="sub">{cls?.code ?? cls?.name ?? ''}</Text>
      </View>
      {item.weight !== null ? (
        <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: big ? colors.ink : colors.chip }}>
          <Text numeric style={{ fontSize: 12, fontFamily: font.bold, color: big ? colors.inkText : colors.ink }}>{item.weight}%</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
