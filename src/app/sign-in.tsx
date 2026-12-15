import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, TextInput, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Text } from '@/ui/Text';

function redirectTo(next: string) {
  return Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin + next : undefined;
}

export default function SignIn() {
  const { next = '/' } = useLocalSearchParams<{ next?: string }>();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  const valid = /^\S+@\S+\.\S+$/.test(email.trim());

  async function sendLink() {
    setError(null);
    setState('sending');
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirectTo(next) } });
    if (error) {
      setState('idle');
      setError(error.status === 429 ? 'Too many sign-in emails. Wait a minute, then try again.' : 'We couldn’t send the email. Check the address and try again.');
      return;
    }
    setState('sent');
  }

  async function google() {
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirectTo(next) } });
    if (error) setError('Google sign-in isn’t available right now. Use your email instead.');
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper, paddingHorizontal: 20, paddingTop: 72, gap: 22, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
      <View style={{ gap: 10 }}>
        <Text variant="sub">Save your plan</Text>
        <Text variant="h1" accessibilityRole="header">Sign in to Semly</Text>
      </View>
      {state === 'sent' ? (
        <Card>
          <Text variant="title">Check your email</Text>
          <Text variant="sub" style={{ fontSize: 15, lineHeight: 21 }}>We sent a sign-in link to {email.trim()}. Open it on this device to continue.</Text>
        </Card>
      ) : (
        <>
          <Button label="Continue with Google" onPress={google} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
            <Text variant="sub">or use your email</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
          </View>
          <TextInput
            accessibilityLabel="Email address"
            value={email}
            onChangeText={setEmail}
            placeholder="you@school.edu"
            placeholderTextColor={colors.ash}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            style={{ minHeight: 56, paddingHorizontal: 18, borderRadius: 18, backgroundColor: colors.surface, fontSize: 17, fontFamily: font.medium, color: colors.ink }}
          />
          <Button label={state === 'sending' ? 'Sending…' : 'Email me a sign-in link'} variant="secondary" disabled={!valid || state === 'sending'} onPress={sendLink} />
        </>
      )}
      {error ? <Text accessibilityRole="alert" style={{ color: colors.ink, fontFamily: font.semibold }}>{error}</Text> : null}
    </View>
  );
}
