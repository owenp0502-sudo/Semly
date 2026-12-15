import { router } from 'expo-router';
import { View } from 'react-native';
import { colors } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Text } from '@/ui/Text';

// Placeholder until Stripe checkout lands (Plan 6).
export default function Upgrade() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper, padding: 20, paddingTop: 56, gap: 20, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
      <Text variant="h1">Semly Pro</Text>
      <Card>
        <Text variant="title">Checkout opens soon</Text>
        <Text variant="sub">You can start free now and upgrade any time from Settings.</Text>
      </Card>
      <Button label="Start free" onPress={() => router.replace({ pathname: '/sign-in', params: { next: '/add' } })} />
    </View>
  );
}
