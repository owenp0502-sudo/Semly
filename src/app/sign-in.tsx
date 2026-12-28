import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, ScrollView, TextInput, View } from 'react-native';
import { takeAuthError } from '@/features/auth/authError';
import { supabase } from '@/lib/supabase';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Logo, LogoMark } from '@/ui/Logo';
import { Rise } from '@/ui/motion';
import { RulerStrip } from '@/ui/RulerStrip';
import { Text } from '@/ui/Text';
import { useLayout } from '@/ui/useLayout';

const SHAPE = [1, 1, 2, 1, 2, 1, 3, 4, 1, 2, 1, 2, 3, 1, 2, 4];

function redirectTo(next: string) {
  return Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin + next : undefined;
}

export default function SignIn() {
  const { wide } = useLayout();
  const { next = '/' } = useLocalSearchParams<{ next?: string }>();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(() => takeAuthError());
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

  const form = (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: wide ? 'center' : 'flex-start', paddingHorizontal: 20, paddingTop: wide ? 40 : 44, paddingBottom: 40, gap: 22, width: '100%', maxWidth: 460, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      {wide ? null : <><Logo /><RulerStrip weeks={SHAPE} height={64} /></>}
      <Rise delay={300} style={{ gap: 10 }}>
        <Text variant="display" accessibilityRole="header">Sign in to Semly</Text>
        <Text variant="sub" style={{ fontSize: 15, lineHeight: 21 }}>Your deadlines, notes and an AI that studies with you, all from your own class files.</Text>
      </Rise>
      {state === 'sent' ? (
        <Card>
          <Text variant="title">Check your email</Text>
          <Text variant="sub" style={{ fontSize: 15, lineHeight: 21 }}>We sent a sign-in link to {email.trim()}. Open it on this device to continue.</Text>
        </Card>
      ) : (
        <Rise delay={450} style={{ gap: 22 }}>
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
        </Rise>
      )}
      {error ? <Text accessibilityRole="alert" style={{ color: colors.ink, fontFamily: font.semibold }}>{error}</Text> : null}
    </ScrollView>
  );
  if (!wide) return <View style={{ flex: 1, backgroundColor: colors.paper }}>{form}</View>;
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.paper, padding: 16 }}>
      <View style={{ flex: 1.1, backgroundColor: colors.ink, borderRadius: 32, padding: 40, justifyContent: 'space-between', overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
          <LogoMark size={38} onDark />
          <Text style={{ color: colors.inkText, fontFamily: font.bold, fontSize: 23, letterSpacing: -1 }}>Semly</Text>
        </View>
        <View style={{ gap: 18 }}>
          <Text style={{ color: colors.inkText, fontFamily: font.bold, fontSize: 54, lineHeight: 56, letterSpacing: -2.4, maxWidth: 520 }}>Every class, handled.</Text>
          <Text style={{ color: colors.inkMuted, fontSize: 18, lineHeight: 27, maxWidth: 440 }}>Upload your syllabi, slides and notes. Semly keeps every deadline, builds your study guides, and quizzes you from your own files.</Text>
        </View>
        <RulerStrip weeks={SHAPE} dark height={92} />
      </View>
      <View style={{ flex: 1 }}>{form}</View>
    </View>
  );
}
