import { router } from 'expo-router';
import { View } from 'react-native';
import { colors } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { LogoMark } from '@/ui/Logo';
import { Text } from '@/ui/Text';

export default function NotFound() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 18 }}>
      <LogoMark size={52} />
      <Text variant="h1" accessibilityRole="header" style={{ textAlign: 'center' }}>There’s nothing here.</Text>
      <Text variant="sub" style={{ fontSize: 15, lineHeight: 21, textAlign: 'center', maxWidth: 340 }}>The link may be old, or the page was deleted.</Text>
      <Button label="Go home" onPress={() => router.replace('/')} style={{ paddingHorizontal: 28 }} />
    </View>
  );
}
