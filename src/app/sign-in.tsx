import { View } from 'react-native';
import { colors } from '@/theme/tokens';
import { Text } from '@/ui/Text';

// Replaced in Task 6.
export default function SignIn() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper, padding: 20, paddingTop: 56 }}>
      <Text variant="h1">Sign in</Text>
    </View>
  );
}
