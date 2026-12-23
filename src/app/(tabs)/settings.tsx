import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, TextInput, View } from 'react-native';
import { useAuth } from '@/features/auth/AuthProvider';
import { calendarUrl, googleCalendarUrl, webcalUrl } from '@/features/semester/calendarLink';
import { collectMyData, deleteAccount, downloadText } from '@/features/settings/account';
import { PLANS } from '@/features/plans/plans';
import { homeScreenSteps } from '@/features/settings/homeScreen';
import { ProfileCard } from '@/features/settings/ProfileCard';
import { Group, Row, Segments, Toggle } from '@/features/settings/rows';
import { supabase } from '@/lib/supabase';
import type { ProfileUpdate, ReminderLead } from '@/lib/types';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Rise } from '@/ui/motion';
import { Screen } from '@/ui/Screen';
import { useSnack } from '@/ui/Snack';
import { Text } from '@/ui/Text';
import { useLayout } from '@/ui/useLayout';

const LEADS: { value: ReminderLead; label: string }[] = [
  { value: 'day', label: 'Day before' },
  { value: 'few_days', label: 'Few days' },
  { value: 'week', label: 'Week' },
];

export default function Settings() {
  const { wide } = useLayout();
  const { profile, session, userId, refreshProfile } = useAuth();
  const snack = useSnack();
  const [auto, setAuto] = useState(!!profile?.auto_organize);
  const [lead, setLead] = useState<ReminderLead>(profile?.reminder_lead ?? 'few_days');
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState<'no' | 'asking' | 'working'>('no');
  const [typed, setTyped] = useState('');
  const token = profile?.calendar_token;
  const steps = homeScreenSteps();

  async function save(patch: ProfileUpdate): Promise<boolean> {
    const { error } = await supabase.from('profiles').update(patch).eq('id', userId!);
    if (error) {
      snack('That didn’t save. Try again.');
      return false;
    }
    await refreshProfile();
    return true;
  }

  async function exportData() {
    setExporting(true);
    const text = await collectMyData(userId!);
    setExporting(false);
    if (!text) return snack('Couldn’t gather your data. Try again.');
    downloadText('semly-data.json', text);
    snack('Your data is downloading.');
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.replace('/sign-in');
  }

  async function removeAccount() {
    setDeleting('working');
    if (await deleteAccount()) {
      await supabase.auth.signOut({ scope: 'local' });
      router.replace('/onboarding');
    } else {
      setDeleting('asking');
      snack('Your account wasn’t deleted. Try again in a minute.');
    }
  }

  return (
    <Screen title="Settings">
      <View style={{ gap: 26, width: '100%', maxWidth: wide ? 640 : undefined }}>
        <Rise>
          <ProfileCard profile={profile} email={session?.user.email ?? null} onSave={save} />
        </Rise>

        <Rise delay={80} style={{ gap: 26 }}>
          <Group title="Study">
            <Row
              first
              icon="spark"
              title="Always organize my notes"
              body="New notes become study guides on their own. Your originals stay."
              right={<Toggle label="Always organize my notes" value={auto} onChange={async (v) => { setAuto(v); if (!(await save({ auto_organize: v }))) setAuto(!v); }} />}
            />
            <Row icon="bell" title="Remind me before deadlines" body="Reminders aren’t sending yet. Semly keeps your pick for when they start.">
              <Segments options={LEADS} value={lead} onChange={async (v) => { const old = lead; setLead(v); if (!(await save({ reminder_lead: v }))) setLead(old); }} />
            </Row>
          </Group>

          {token ? (
            <Group title="Calendar">
              <Row first icon="calendar" title="Google Calendar" body="Adds every deadline and keeps it updated." onPress={() => Linking.openURL(googleCalendarUrl(token))} />
              <Row icon="calendar" title="Apple or Outlook" onPress={() => Linking.openURL(webcalUrl(token))} />
              <Row icon="text" title="Copy my calendar link" body="Anyone with this link can see your deadlines." onPress={async () => { await Clipboard.setStringAsync(calendarUrl(token)); snack('Calendar link copied.'); }} />
            </Group>
          ) : null}

          <Group title="Semly">
            <Row
              first
              icon="award"
              title={`You’re on ${PLANS[profile?.plan ?? 'free'].name}`}
              body={profile?.plan_interest && profile.plan === 'free' ? `You picked ${PLANS[profile.plan_interest].name}. It isn’t open yet.` : 'See the plans and what each one adds.'}
              onPress={() => router.push('/upgrade')}
            />
            {steps ? <Row icon="phone" title="Put Semly on your home screen" body={steps} /> : null}
          </Group>

          <Group title="Account">
            {Platform.OS === 'web' ? <Row first icon="download" title={exporting ? 'Gathering your data…' : 'Download my data'} body="Your classes, deadlines, notes and file details in one file." onPress={exporting ? undefined : exportData} /> : null}
            <Row first={Platform.OS !== 'web'} icon="signout" title="Sign out" onPress={signOut} />
            {deleting === 'no' ? (
              <Row icon="trash" title="Delete my account" onPress={() => setDeleting('asking')} />
            ) : (
              <Row icon="trash" title="Delete your account?" body="Every class, deadline, note and file is removed for good. This can’t be undone. Type DELETE to confirm.">
                <TextInput
                  accessibilityLabel="Type DELETE to confirm"
                  value={typed}
                  onChangeText={setTyped}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  placeholder="DELETE"
                  placeholderTextColor={colors.mist}
                  style={{ minHeight: 48, borderRadius: 14, paddingHorizontal: 14, backgroundColor: colors.chip, fontSize: 16, fontFamily: font.semibold, color: colors.ink }}
                />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Button label="Keep it" variant="secondary" onPress={() => { setDeleting('no'); setTyped(''); }} style={{ flex: 1 }} />
                  <Button label={deleting === 'working' ? 'Deleting…' : 'Delete for good'} disabled={typed.trim() !== 'DELETE' || deleting === 'working'} onPress={removeAccount} style={{ flex: 1 }} />
                </View>
              </Row>
            )}
          </Group>

          <Text variant="sub" style={{ paddingHorizontal: 4 }}>Semly {Constants.expoConfig?.version ?? ''}</Text>
        </Rise>
      </View>
    </Screen>
  );
}
