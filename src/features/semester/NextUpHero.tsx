import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { success } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { Pressy } from '@/ui/motion';
import { RulerStrip } from '@/ui/RulerStrip';
import { Text } from '@/ui/Text';
import { fmtDay } from './format';
import { relativeDue } from './relative';
import { dueOn, type ClassRow, type ItemRow } from './useSemester';
import type { RulerWeek } from './weeks';

type Props = { item: ItemRow | null; cls?: ClassRow; today: string; ruler: RulerWeek[]; currentWeek: number | null; onDone?: (item: ItemRow, done: boolean) => void };

/** The top of Today: the very next deadline, big, over the semester so far. */
export function NextUpHero({ item, cls, today, ruler, currentWeek, onDone }: Props) {
  const due = item ? dueOn(item) : null;
  const when = due ? relativeDue(due, today) : null;
  const label = item ? `Next up: ${item.title}, ${cls?.code ?? cls?.name ?? ''}, ${when}` : 'Nothing due';
  return (
    <View style={{ backgroundColor: colors.ink, borderRadius: 30, padding: 22, gap: 18 }}>
      <Pressy
        scaleTo={0.985}
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => (item && cls ? router.push(`/class/${cls.id}`) : router.push('/semester'))}
        style={{ gap: 18 }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ backgroundColor: colors.inkText, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5 }}>
            <Text style={{ fontFamily: font.bold, fontSize: 13, color: colors.ink }}>{when ?? 'All clear'}</Text>
          </View>
          {item?.weight ? <Text numeric style={{ color: colors.inkMuted, fontFamily: font.semibold, fontSize: 13 }}>{item.weight}% of the grade</Text> : null}
        </View>
        <View style={{ gap: 6 }}>
          <Text style={{ color: colors.inkText, fontFamily: font.bold, fontSize: 30, lineHeight: 33, letterSpacing: -1 }} numberOfLines={3}>
            {item ? item.title : 'Nothing due. Enjoy it.'}
          </Text>
          {item ? (
            <Text style={{ color: colors.inkMuted, fontSize: 15 }}>
              {[cls?.code ?? cls?.name, due ? fmtDay(due) : null].filter(Boolean).join(', ')}
            </Text>
          ) : null}
        </View>
      </Pressy>
      {ruler.length ? <RulerStrip weeks={ruler.map((w) => w.marks.length)} filled={currentWeek ?? 0} dark height={42} /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: item && onDone ? 40 : 0 }}>
        <Text numeric style={{ color: colors.inkMuted, fontSize: 12, fontFamily: font.medium }}>
          {!ruler.length ? '' : currentWeek ? `Week ${currentWeek} of ${ruler.length}` : `${ruler.length} weeks`}
        </Text>
        {item && onDone ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Mark ${item.title} done`}
            onPress={() => {
              success();
              onDone(item, true);
            }}
            style={{ minHeight: 40, borderRadius: 20, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#262625' }}
          >
            <Icon name="check" size={14} strokeWidth={2.6} color={colors.inkText} />
            <Text style={{ color: colors.inkText, fontSize: 14, fontFamily: font.semibold }}>Mark done</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
