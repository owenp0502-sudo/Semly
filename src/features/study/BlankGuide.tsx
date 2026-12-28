import { View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { Decor, GhostBox, GhostLine } from '@/ui/Ghost';
import { Text } from '@/ui/Text';

const Part = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <View style={{ flexDirection: 'row', gap: 14 }}>
    <View style={{ flex: 1, gap: 9 }}>
      <Text style={{ fontSize: 12, fontFamily: font.semibold, color: colors.ash }}>{label}</Text>
      {children}
    </View>
    <GhostBox style={{ width: 38, height: 50, borderRadius: 6 }} />
  </View>
);

/** An empty study guide: the kinds of parts one has, each with a blank page picture beside it. */
export function BlankGuide() {
  return (
    <Decor style={{ backgroundColor: colors.surface, borderRadius: 24, padding: 20, gap: 22 }}>
      <View style={{ gap: 10 }}>
        <GhostLine width="62%" height={16} />
        <GhostLine width="38%" height={16} />
      </View>
      <Part label="Terms">
        <View style={{ backgroundColor: colors.paper, borderRadius: 14, padding: 14, gap: 9 }}>
          <GhostLine width="34%" height={10} />
          <GhostLine width="92%" />
          <GhostLine width="70%" />
        </View>
      </Part>
      <Part label="Key points">
        <GhostLine width="80%" />
        <GhostLine width="66%" style={{ marginLeft: 18 }} />
        <GhostLine width="58%" style={{ marginLeft: 36 }} />
      </Part>
      <Part label="Examples">
        <View style={{ borderLeftWidth: 3, borderLeftColor: colors.mist, paddingLeft: 12, gap: 9, paddingVertical: 3 }}>
          <GhostLine width="88%" />
          <GhostLine width="54%" />
        </View>
      </Part>
      <Part label="Figures from your pages">
        <GhostBox style={{ height: 96, borderRadius: 14 }} />
      </Part>
    </Decor>
  );
}

/** The shape of a practice question, before there's anything to ask about. */
export function BlankQuestion() {
  return (
    <Decor style={{ gap: 8 }}>
      <View style={{ backgroundColor: colors.ink, borderRadius: 26, padding: 20, height: 130, justifyContent: 'flex-end', gap: 10 }}>
        <GhostLine dark width="28%" />
        <GhostLine dark width="86%" height={13} />
        <GhostLine dark width="58%" height={13} />
      </View>
      {['62%', '74%', '48%', '66%'].map((w, i) => (
        <View key={w} style={{ height: 46, borderRadius: 18, backgroundColor: colors.surface, justifyContent: 'center', paddingHorizontal: 16, opacity: 1 - i * 0.18 }}><GhostLine width={w as `${number}%`} height={9} /></View>
      ))}
    </Decor>
  );
}
