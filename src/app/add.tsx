import { router } from 'expo-router';
import { View } from 'react-native';
import { colors } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Text } from '@/ui/Text';

// Placeholder until the upload plan lands (Plan 3).
export default function Add() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper, padding: 20, paddingTop: 56, gap: 20 }}>
      <Text variant="h1">Add to Semly</Text>
      <Card>
        <Text variant="title">Uploads are coming next</Text>
        <Text variant="sub">Photos, files and pasted text will land here in the next update.</Text>
      </Card>
      <Button label="Close" variant="secondary" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
    </View>
  );
}
