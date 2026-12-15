import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/icons';
import { Text } from '@/ui/Text';
import { useOnboarding } from './OnboardingProvider';
import { requestPushIfPossible } from './pushPreference';
import { STEPS, type Option } from './steps';

type Props = { onGetPro: () => void; onStartFree: () => void; onSignIn?: () => void };

const PUSH_NOTE = 'Notifications on iPhone work after you add Semly to your Home Screen. We’ll email you reminders until then.';
const PRO_LINES = {
  tutor: 'A tutor for every class, with practice questions written from your own slides and notes',
  chat: 'Unlimited questions about your syllabi and files',
};

export function OnboardingFlow({ onGetPro, onStartFree, onSignIn }: Props) {
  const { state, dispatch, tailored, ready } = useOnboarding();
  const [phase, setPhase] = useState<'summary' | 'offer'>('summary');
  const [pushNote, setPushNote] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  if (!ready) return null;

  const wrap = (children: React.ReactNode) => (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ flexGrow: 1, paddingTop: 48 + insets.top, paddingBottom: 32 + insets.bottom, paddingHorizontal: 20, gap: 24, width: '100%', maxWidth: 560, alignSelf: 'center' }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );

  if (state.done && phase === 'summary') {
    return wrap(
      <>
        <Text variant="sub">Your plan is ready</Text>
        <Text variant="h1" accessibilityRole="header">{state.answers.name ? `Built for you, ${state.answers.name}.` : 'Built for you.'}</Text>
        <Card style={{ gap: 14 }}>
          {tailored.summary.map((line) => (
            <View key={line} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.ink, marginTop: 7 }} />
              <Text style={{ flex: 1, fontSize: 16, lineHeight: 22 }}>{line}</Text>
            </View>
          ))}
        </Card>
        <View style={{ flex: 1 }} />
        <Button label="Continue" onPress={() => setPhase('offer')} />
        <Button label="Back" variant="ghost" onPress={() => dispatch({ type: 'back' })} />
      </>,
    );
  }

  if (state.done && phase === 'offer') {
    return wrap(
      <>
        <Text variant="sub">Semly Pro</Text>
        <Text variant="h1" accessibilityRole="header">Study smarter for every class.</Text>
        <Card dark style={{ gap: 16, padding: 22 }}>
          {tailored.offerLeads.map((k) => (
            <Text key={k} style={{ color: colors.inkText, fontSize: 16, lineHeight: 22, fontFamily: font.medium }}>{PRO_LINES[k]}</Text>
          ))}
          <View style={{ height: 1, backgroundColor: '#333333' }} />
          <Text style={{ color: colors.inkMuted, fontSize: 14 }}>[PRICE] a month, or [PRICE] for the whole term</Text>
        </Card>
        <Text variant="sub">The scanner, your semester, the calendar link and the vault stay free.</Text>
        <View style={{ flex: 1 }} />
        <Button label="Get Pro" onPress={onGetPro} />
        <Button label="Start free" variant="secondary" onPress={onStartFree} />
      </>,
    );
  }

  const step = STEPS[state.index];
  const a = state.answers;
  const canContinue = step.id !== 'name' || !!a.name?.trim();

  const choice = (o: Option, selected: boolean, onPress: () => void, multi: boolean) => (
    <Pressable
      key={o.value}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityLabel={o.label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={{ minHeight: 56, paddingHorizontal: 18, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: selected ? colors.ink : colors.surface }}
    >
      <View style={{ width: 22, height: 22, borderRadius: multi ? 6 : 11, borderWidth: 1.5, borderColor: selected ? colors.inkText : colors.mist, backgroundColor: selected ? colors.inkText : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {selected ? <Icon name="check" size={14} strokeWidth={3} /> : null}
      </View>
      <Text style={{ flex: 1, fontSize: 16, color: selected ? colors.inkText : colors.ink, fontFamily: selected ? font.semibold : font.regular }}>{o.label}</Text>
    </Pressable>
  );

  const input = (label: string, value: string | undefined, onChange: (v: string) => void, placeholder: string) => (
    <TextInput
      accessibilityLabel={label}
      value={value ?? ''}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={colors.ash}
      style={{ minHeight: 56, paddingHorizontal: 18, borderRadius: 18, backgroundColor: colors.surface, fontSize: 17, fontFamily: font.medium, color: colors.ink }}
    />
  );

  const body = (() => {
    switch (step.kind) {
      case 'text':
        return input('Your first name', a.name, (v) => dispatch({ type: 'answer', field: 'name', value: v }), 'First name');
      case 'search':
        return input('Your school', a.school, (v) => dispatch({ type: 'answer', field: 'school', value: v }), 'School name');
      case 'pair':
        return (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {step.options!.map((o) => (
                <Pressable
                  key={o.value}
                  accessibilityRole="radio"
                  accessibilityLabel={o.label}
                  accessibilityState={{ checked: a.year === o.value }}
                  onPress={() => dispatch({ type: 'answer', field: 'year', value: o.value })}
                  style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', backgroundColor: a.year === o.value ? colors.ink : colors.surface }}
                >
                  <Text style={{ fontSize: 15, fontFamily: font.medium, color: a.year === o.value ? colors.inkText : colors.ink }}>{o.label}</Text>
                </Pressable>
              ))}
            </View>
            {input('Your major', a.major, (v) => dispatch({ type: 'answer', field: 'major', value: v }), 'Major')}
          </View>
        );
      case 'multi': {
        const field = step.id === 'goals' ? 'goals' : 'struggles';
        return <View style={{ gap: 8 }}>{step.options!.map((o) => choice(o, a[field].includes(o.value), () => dispatch({ type: 'answer', field, value: o.value }), true))}</View>;
      }
      case 'single':
        return <View style={{ gap: 8 }}>{step.options!.map((o) => choice(o, a.workHours === o.value, () => dispatch({ type: 'answer', field: 'workHours', value: o.value as never }), false))}</View>;
      case 'reminders':
        return (
          <View style={{ gap: 8 }}>
            {step.options!.map((o) => choice(o, (a.reminderLead ?? 'few_days') === o.value, () => dispatch({ type: 'answer', field: 'reminderLead', value: o.value as never }), false))}
            <View style={{ height: 8 }} />
            {choice({ value: 'push', label: 'Also send notifications to this device' }, !!a.wantsPush, async () => {
              const want = !a.wantsPush;
              dispatch({ type: 'answer', field: 'wantsPush', value: want });
              setPushNote(null);
              if (want) {
                const r = await requestPushIfPossible();
                if (r === 'needs_home_screen') setPushNote(PUSH_NOTE);
                else if (r === 'unsupported') setPushNote('This browser can’t show notifications. We’ll email you reminders instead.');
                else if (r === 'denied') setPushNote('Notifications are blocked in your browser settings. We’ll email you reminders instead.');
              }
            }, true)}
            {pushNote ? <Text variant="sub" style={{ paddingHorizontal: 4 }}>{pushNote}</Text> : null}
          </View>
        );
    }
  })();

  return wrap(
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {state.index > 0 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => dispatch({ type: 'back' })} style={{ minHeight: 44, minWidth: 44, justifyContent: 'center' }}>
            <Text variant="label" style={{ color: colors.ash }}>Back</Text>
          </Pressable>
        ) : null}
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: STEPS.length, now: state.index + 1 }}
          style={{ flex: 1, flexDirection: 'row', gap: 4 }}
        >
          {STEPS.map((s, i) => (
            <View key={s.id} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= state.index ? colors.ink : colors.line }} />
          ))}
        </View>
        {state.index > 0 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Skip" onPress={() => dispatch({ type: 'skip' })} style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' }}>
            <Text variant="label" style={{ color: colors.ash }}>Skip</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={{ gap: 8 }}>
        <Text variant="h1" accessibilityRole="header" style={{ fontSize: 30, lineHeight: 33 }}>{step.title}</Text>
        {step.hint ? <Text variant="sub" style={{ fontSize: 15 }}>{step.hint}</Text> : null}
      </View>
      {body}
      <View style={{ flex: 1 }} />
      <Button label="Continue" disabled={!canContinue} onPress={() => dispatch({ type: 'next' })} />
      {state.index === 0 && onSignIn ? <Button label="I already have an account" variant="ghost" onPress={onSignIn} /> : null}
    </>,
  );
}
