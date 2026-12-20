import { View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { Rise } from '@/ui/motion';
import { RulerStrip } from '@/ui/RulerStrip';
import { Text } from '@/ui/Text';
import type { Answers } from './state';
import { GOALS } from './steps';

// A made-up but believable semester: light weeks, a midterm bump, a heavy finals stretch
const SHAPE = [1, 1, 2, 1, 2, 1, 3, 4, 1, 2, 1, 2, 3, 1, 2, 4];

type Props = { answers: Answers; step: number; total: number; done?: boolean };

/** The black card at the top of the survey. It fills in as the student answers and is the survey's progress bar. */
export function SemesterCard({ answers, step, total, done }: Props) {
  const name = answers.name?.trim();
  const meta = [answers.school, answers.year, answers.major].map((v) => v?.trim()).filter(Boolean).join(', ');
  const chips = GOALS.filter((g) => answers.goals.includes(g.value));
  const filled = done ? SHAPE.length : Math.round((step / total) * SHAPE.length);
  return (
    <View
      accessibilityRole="progressbar"
      accessible
      accessibilityLabel="Survey progress"
      accessibilityValue={{ min: 0, max: total, now: Math.min(step + 1, total) }}
      style={{ backgroundColor: colors.ink, borderRadius: 28, padding: 20, gap: 16, overflow: 'hidden' }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: colors.inkText, fontFamily: font.bold, fontSize: 15, letterSpacing: -0.3 }}>Semly</Text>
        <Text numeric style={{ color: colors.inkMuted, fontSize: 12, fontFamily: font.medium }}>
          {done ? 'Ready' : `${Math.min(step + 1, total)} of ${total}`}
        </Text>
      </View>
      <View style={{ gap: 6 }}>
        <Text style={{ color: colors.inkText, fontFamily: font.bold, fontSize: 26, lineHeight: 29, letterSpacing: -0.9 }}>
          {name ? `${name}’s semester` : 'Your semester'}
        </Text>
        {meta ? <Text style={{ color: colors.inkMuted, fontSize: 14, lineHeight: 19 }}>{meta}</Text> : null}
      </View>
      {chips.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {chips.map((g) => (
            <Rise key={g.value} distance={6}>
              <View style={{ borderWidth: 1, borderColor: '#4A4A48', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 }}>
                <Text style={{ color: colors.inkText, fontSize: 12, fontFamily: font.medium }}>{g.short ?? g.label}</Text>
              </View>
            </Rise>
          ))}
        </View>
      ) : null}
      <RulerStrip weeks={SHAPE} filled={filled} dark height={44} />
    </View>
  );
}
