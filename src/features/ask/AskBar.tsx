import { router } from 'expo-router';
import { View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { Icon } from '@/ui/icons';
import { Pressy } from '@/ui/motion';
import { Text } from '@/ui/Text';

/** The way into Ask from any page. */
export function AskBar({ classId, label = 'Ask about your classes' }: { classId?: string; label?: string }) {
  return (
    <Pressy scaleTo={0.985} accessibilityRole="button" accessibilityLabel={label} onPress={() => router.push(classId ? `/ask?class=${classId}` : '/ask')}
      style={{ minHeight: 60, borderRadius: 30, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 22, paddingRight: 8 }}>
      <Text style={{ flex: 1, fontSize: 16, fontFamily: font.medium, color: colors.ash }}>{label}</Text>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}><Icon name="up" size={18} color={colors.inkText} strokeWidth={2.2} /></View>
    </Pressy>
  );
}
