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
