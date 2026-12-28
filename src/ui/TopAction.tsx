import { router } from 'expo-router';
import { colors, font } from '@/theme/tokens';
import { Icon, type IconName } from './icons';
import { Pressy } from './motion';
import { Text } from './Text';

/** The one action in a page's top corner. It always says what it does: a bare plus next to tabs reads as "new tab". */
export function TopAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressy accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={{ minHeight: 46, borderRadius: 23, paddingLeft: 15, paddingRight: 19, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.ink }}>
      <Icon name={icon} size={18} strokeWidth={2} color={colors.inkText} />
      <Text style={{ fontSize: 15, fontFamily: font.semibold, color: colors.inkText }}>{label}</Text>
    </Pressy>
  );
}

export const UploadButton = () => <TopAction icon="upload" label="Upload" onPress={() => router.push('/add')} />;
