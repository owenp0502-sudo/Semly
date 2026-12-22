import { router } from 'expo-router';
import { Pressable } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { Icon } from './icons';
import { Text } from './Text';

/** Goes back, or to `fallback` when the page was opened directly. */
export function BackLink({ label = 'Back', fallback }: { label?: string; fallback: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback as never))}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, alignSelf: 'flex-start' }}
    >
      <Icon name="back" color={colors.ash} />
      <Text style={{ color: colors.ash, fontSize: 15, fontFamily: font.medium }}>{label}</Text>
    </Pressable>
  );
}
