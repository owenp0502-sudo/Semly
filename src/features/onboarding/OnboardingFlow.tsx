import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { select, success } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { Pressy, Rise } from '@/ui/motion';
import { Text } from '@/ui/Text';
import { useLayout } from '@/ui/useLayout';
import { PlanCards } from '@/features/plans/PlanCards';
import { CHECKOUT_OPEN } from '@/features/plans/plans';
import { useOnboarding } from './OnboardingProvider';
import { requestPushIfPossible } from './pushPreference';
import { SemesterCard } from './SemesterCard';
import { STEPS, type Option } from './steps';

type Props = { onStartFree: () => void; onSignIn?: () => void };

const PUSH_NOTE = 'On iPhone, notifications need Semly on your Home Screen. You can add it later from Settings.';

function Check({ on, round }: { on: boolean; round?: boolean }) {
  return (
    <View style={{ width: 22, height: 22, borderRadius: round ? 11 : 7, borderWidth: 1.5, borderColor: on ? colors.inkText : colors.mist, backgroundColor: on ? colors.inkText : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {on ? <Icon name="check" size={13} strokeWidth={3} /> : null}
    </View>
  );
}

export function OnboardingFlow({ onStartFree, onSignIn }: Props) {
  const { state, dispatch, tailored, ready } = useOnboarding();
  const [phase, setPhase] = useState<'summary' | 'offer'>('summary');
  const [pushNote, setPushNote] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const { wide } = useLayout();
  if (!ready) return null;

  const a = state.answers;
  const wrap = (children: React.ReactNode, maxWidth = 560) => (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: wide ? 'center' : 'flex-start', paddingTop: 20 + insets.top, paddingBottom: 28 + insets.bottom, paddingHorizontal: 20, gap: 22, width: '100%', maxWidth, alignSelf: 'center' }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );

  if (state.done && phase === 'summary') {
    return wrap(
      <>
        <View style={{ height: 24 }} />
        <SemesterCard answers={a} step={STEPS.length} total={STEPS.length} done />
        <Rise delay={150}>
          <Text variant="display" accessibilityRole="header">{a.name ? `You’re set, ${a.name}.` : 'You’re set.'}</Text>
        </Rise>
        <View style={{ gap: 10 }}>
          {tailored.summary.map((line, i) => (
            <Rise key={line} delay={350 + i * 140}>
              <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: colors.surface, borderRadius: 18, padding: 16 }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="check" size={14} color={colors.inkText} strokeWidth={3} />
                </View>
                <Text style={{ flex: 1, fontSize: 16, lineHeight: 22, fontFamily: font.medium }}>{line}</Text>
              </View>
            </Rise>
          ))}
        </View>
        {wide ? null : <View style={{ flex: 1 }} />}
        <Button label="Continue" onPress={() => { success(); setPhase('offer'); }} />
        <Button label="Back" variant="ghost" onPress={() => dispatch({ type: 'back' })} />
      </>,
    );
  }

  if (state.done && phase === 'offer') {
    return wrap(
      <>
        <Rise style={{ gap: 10, paddingTop: 16 }}>
          <Text variant="display" accessibilityRole="header" style={{ textAlign: wide ? 'center' : 'left' }}>Start free. Add more when you want it.</Text>
          {CHECKOUT_OPEN ? null : <Text variant="sub" style={{ fontSize: 15, lineHeight: 21, textAlign: wide ? 'center' : 'left' }}>Plus and Pro aren’t open yet. Choose one to save your pick. You won’t be charged.</Text>}
        </Rise>
        <Button label={a.plan ? 'Continue' : 'Start free'} variant="secondary" onPress={onStartFree} style={{ alignSelf: wide ? 'center' : 'stretch' }} />
        <PlanCards picked={a.plan ?? null} onPick={(p) => dispatch({ type: 'answer', field: 'plan', value: p ?? undefined })} onFree={onStartFree} />
      </>,
      wide ? 1080 : 560,
    );
  }

  const step = STEPS[state.index];
  const canContinue = step.id !== 'name' || !!a.name?.trim();

  const tile = (o: Option, on: boolean, onPress: () => void) => (
    <Pressy
      key={o.value}
      haptic={false}
      accessibilityRole="checkbox"
      accessibilityLabel={o.label}
      accessibilityState={{ checked: on }}
      onPress={() => { select(); onPress(); }}
      outerStyle={{ flexBasis: '46%', flexGrow: 1 }}
      style={{ flexGrow: 1, minHeight: 118, borderRadius: 22, padding: 16, justifyContent: 'space-between', gap: 14, backgroundColor: on ? colors.ink : colors.surface }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: on ? '#262625' : colors.chip, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={o.icon ?? 'spark'} size={19} color={on ? colors.inkText : colors.ink} />
        </View>
        <Check on={on} />
      </View>
      <Text style={{ fontSize: 15, lineHeight: 19, fontFamily: font.semibold, letterSpacing: -0.2, color: on ? colors.inkText : colors.ink }}>{o.label}</Text>
    </Pressy>
  );

  const row = (o: Option, on: boolean, onPress: () => void, multi = false) => (
    <Pressy
      key={o.value}
      haptic={false}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityLabel={o.label}
      accessibilityState={{ checked: on }}
      onPress={() => { select(); onPress(); }}
      style={{ minHeight: 60, paddingHorizontal: 18, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: on ? colors.ink : colors.surface }}
    >
      <Check on={on} round={!multi} />
      <Text style={{ flex: 1, fontSize: 16, color: on ? colors.inkText : colors.ink, fontFamily: on ? font.semibold : font.medium }}>{o.label}</Text>
    </Pressy>
  );

  const bigInput = (label: string, value: string | undefined, onChange: (v: string) => void, placeholder: string, submit?: () => void) => (
    <TextInput
      accessibilityLabel={label}
      value={value ?? ''}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={colors.mist}
      autoFocus
      returnKeyType="next"
      onSubmitEditing={submit}
      style={{ paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: colors.ink, fontSize: 30, letterSpacing: -0.8, fontFamily: font.bold, color: colors.ink, outlineStyle: 'none' } as never}
    />
  );
  const next = () => canContinue && dispatch({ type: 'next' });

  const body = (() => {
    switch (step.kind) {
      case 'text':
        return bigInput('Your first name', a.name, (v) => dispatch({ type: 'answer', field: 'name', value: v }), 'First name', next);
      case 'search':
        return bigInput('Your school', a.school, (v) => dispatch({ type: 'answer', field: 'school', value: v }), 'School name', next);
      case 'pair':
        return (
          <View style={{ gap: 22 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {step.options!.map((o) => {
                const on = a.year === o.value;
                return (
                  <Pressy
                    key={o.value}
                    haptic={false}
                    accessibilityRole="radio"
                    accessibilityLabel={o.label}
                    accessibilityState={{ checked: on }}
                    onPress={() => { select(); dispatch({ type: 'answer', field: 'year', value: o.value }); }}
                    style={{ minHeight: 48, paddingHorizontal: 18, borderRadius: 24, justifyContent: 'center', backgroundColor: on ? colors.ink : colors.surface }}
                  >
                    <Text style={{ fontSize: 15, fontFamily: font.semibold, color: on ? colors.inkText : colors.ink }}>{o.label}</Text>
                  </Pressy>
                );
              })}
            </View>
            <TextInput
              accessibilityLabel="Your major"
              value={a.major ?? ''}
              onChangeText={(v) => dispatch({ type: 'answer', field: 'major', value: v })}
              placeholder="Major"
              placeholderTextColor={colors.mist}
              style={{ paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: colors.ink, fontSize: 26, letterSpacing: -0.6, fontFamily: font.bold, color: colors.ink, outlineStyle: 'none' } as never}
            />
          </View>
        );
      case 'multi': {
        const field = step.id === 'goals' ? 'goals' : 'struggles';
        return (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {step.options!.map((o) => tile(o, a[field].includes(o.value), () => dispatch({ type: 'answer', field, value: o.value })))}
          </View>
        );
      }
      case 'single':
        return <View style={{ gap: 8 }}>{step.options!.map((o) => row(o, a.workHours === o.value, () => dispatch({ type: 'answer', field: 'workHours', value: o.value as never })))}</View>;
      case 'reminders':
        return (
          <View style={{ gap: 8 }}>
            {step.options!.map((o) => row(o, (a.reminderLead ?? 'few_days') === o.value, () => dispatch({ type: 'answer', field: 'reminderLead', value: o.value as never })))}
            <View style={{ height: 8 }} />
            {row({ value: 'push', label: 'Also send notifications to this device' }, !!a.wantsPush, async () => {
              const want = !a.wantsPush;
              dispatch({ type: 'answer', field: 'wantsPush', value: want });
              setPushNote(null);
              if (want) {
                const r = await requestPushIfPossible();
                if (r === 'needs_home_screen') setPushNote(PUSH_NOTE);
                else if (r === 'unsupported') setPushNote('This browser can’t show notifications.');
                else if (r === 'denied') setPushNote('Notifications are blocked in your browser settings.');
              }
            }, true)}
            {pushNote ? <Text variant="sub" style={{ paddingHorizontal: 4 }}>{pushNote}</Text> : null}
          </View>
        );
    }
  })();

  return wrap(
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
        {state.index > 0 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => dispatch({ type: 'back' })} hitSlop={8} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name="back" size={18} color={colors.ash} />
            <Text variant="label" style={{ color: colors.ash }}>Back</Text>
          </Pressable>
        ) : <View />}
        {state.index > 0 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Skip" onPress={() => dispatch({ type: 'skip' })} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text variant="label" style={{ color: colors.ash }}>Skip</Text>
          </Pressable>
        ) : null}
      </View>
      <SemesterCard answers={a} step={state.index} total={STEPS.length} />
      <Rise key={step.id} style={{ gap: 22 }}>
        <View style={{ gap: 8 }}>
          <Text variant="h1" accessibilityRole="header" style={{ fontSize: 32, lineHeight: 35 }}>{step.title}</Text>
          {step.hint ? <Text variant="sub" style={{ fontSize: 15 }}>{step.hint}</Text> : null}
        </View>
        {body}
      </Rise>
      {wide ? null : <View style={{ flex: 1 }} />}
      <Button label="Continue" disabled={!canContinue} onPress={next} />
      {state.index === 0 && onSignIn ? <Button label="I already have an account" variant="ghost" onPress={onSignIn} /> : null}
    </>,
  );
}
