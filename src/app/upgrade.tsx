import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors, font } from '@/theme/tokens';
import { BackLink } from '@/ui/BackLink';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons';
import { Rise } from '@/ui/motion';
import { Text } from '@/ui/Text';

const LINES = [
  { title: 'A tutor for every class', body: 'Practice questions written from your own slides and notes.' },
  { title: 'Unlimited questions', body: 'Ask anything about your classes and get answers from your files.' },
  { title: 'Everything in Free', body: 'The scanner and your semester stay free either way.' },
];

/** What Pro will be. Nothing is for sale until checkout and the tutor exist. */
export default function Upgrade() {
  const insets = useSafeAreaInsets();
  const { userId } = useAuth();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={{ flexGrow: 1, paddingTop: 16 + insets.top, paddingBottom: 28 + insets.bottom, paddingHorizontal: 20, gap: 22, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
      <BackLink fallback={userId ? '/settings' : '/onboarding'} />
      <Rise>
        <View style={{ backgroundColor: colors.ink, borderRadius: 30, padding: 24, gap: 24 }}>
          <View style={{ gap: 8 }}>
            <Text accessibilityRole="header" style={{ color: colors.inkText, fontFamily: font.bold, fontSize: 44, lineHeight: 46, letterSpacing: -1.8 }}>Semly Pro</Text>
            <Text style={{ color: colors.inkMuted, fontSize: 15, lineHeight: 21 }}>Not open yet. Here’s what it will add.</Text>
          </View>
          {LINES.map((l) => (
            <View key={l.title} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ marginTop: 2 }}><Icon name="check" size={17} strokeWidth={2.6} color={colors.inkText} /></View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ color: colors.inkText, fontFamily: font.semibold, fontSize: 17, letterSpacing: -0.3 }}>{l.title}</Text>
                <Text style={{ color: colors.inkMuted, fontSize: 14, lineHeight: 20 }}>{l.body}</Text>
              </View>
            </View>
          ))}
        </View>
      </Rise>
      <View style={{ flex: 1 }} />
      {userId ? null : <Button label="Start free" onPress={() => router.replace({ pathname: '/sign-in', params: { next: '/add' } })} />}
    </ScrollView>
  );
}
