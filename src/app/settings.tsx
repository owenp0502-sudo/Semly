import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/features/auth/AuthProvider';
import { supabase } from '@/lib/supabase';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/icons';
import { Text } from '@/ui/Text';

export default function Settings() {
  const insets = useSafeAreaInsets();
  const { profile, userId, refreshProfile } = useAuth();
  const [autoOrganize, setAutoOrganize] = useState(!!profile?.auto_organize);
  const [error, setError] = useState<string | null>(null);

  async function toggle(v: boolean) {
    setAutoOrganize(v);
    setError(null);
    const { error } = await supabase.from('profiles').update({ auto_organize: v }).eq('id', userId!);
    if (error) {
      setAutoOrganize(!v);
      setError('That didn’t save. Try again.');
    } else refreshProfile();
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={{ paddingTop: 16 + insets.top, paddingBottom: 40, paddingHorizontal: 16, gap: 20, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, alignSelf: 'flex-start' }}>
        <Icon name="back" color={colors.ash} />
        <Text style={{ color: colors.ash, fontSize: 15, fontFamily: font.medium }}>Back</Text>
      </Pressable>
      <Text variant="h1" accessibilityRole="header" style={{ paddingHorizontal: 4 }}>Settings</Text>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text variant="title" style={{ fontSize: 16 }}>Always organize my notes</Text>
          <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>New notes get a clean outline right after you add them. Your originals are kept.</Text>
        </View>
        <Switch accessibilityLabel="Always organize my notes" value={autoOrganize} onValueChange={toggle} trackColor={{ true: colors.ink, false: colors.mist }} thumbColor={colors.surface} />
      </Card>
      {error ? <Text accessibilityRole="alert" style={{ fontFamily: font.semibold }}>{error}</Text> : null}
      <Button label="Sign out" variant="secondary" onPress={async () => { await supabase.auth.signOut(); router.replace('/sign-in'); }} />
    </ScrollView>
  );
}
