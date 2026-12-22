import { View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Decor, GhostBox, GhostLine } from '@/ui/Ghost';
import { RulerStrip } from '@/ui/RulerStrip';
import { Text } from '@/ui/Text';

const FLAT = Array(16).fill(1) as number[];

/** The black card at the top of a tab before it has anything: its shape, one line on what goes there, and the way to fill it. */
export function BlankHero({ title, body, action, onAction, ruler }: { title: string; body: string; action: string; onAction: () => void; ruler?: boolean }) {
  return (
    <View style={{ backgroundColor: colors.ink, borderRadius: 30, padding: 22, gap: 20 }}>
      <Decor style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <GhostBox dark style={{ width: 84, height: 28, borderRadius: 14 }} />
        <GhostLine dark width={92} />
      </Decor>
      <View style={{ gap: 8 }}>
        <Text style={{ color: colors.inkText, fontFamily: font.bold, fontSize: 28, lineHeight: 32, letterSpacing: -0.9 }}>{title}</Text>
        <Text style={{ color: colors.inkMuted, fontSize: 15, lineHeight: 21, maxWidth: 520 }}>{body}</Text>
      </View>
      {ruler ? <Decor><RulerStrip weeks={FLAT} filled={0} dark height={18} /></Decor> : null}
      <Button label={action} variant="inverse" onPress={onAction} style={{ alignSelf: 'flex-start' }} />
    </View>
  );
}

/** Two empty class cards. */
export function GhostClasses() {
  return (
    <Decor style={{ flexDirection: 'row', gap: 10 }}>
      {[0, 1].map((i) => (
        <GhostBox key={i} style={{ flex: 1, maxWidth: 240, minHeight: 110, padding: 18, justifyContent: 'space-between', opacity: i ? 0.6 : 1 }}>
          <GhostLine width="60%" height={14} />
          <View style={{ gap: 8 }}>
            <GhostLine width="85%" />
            <GhostLine width="50%" />
          </View>
        </GhostBox>
      ))}
    </Decor>
  );
}
