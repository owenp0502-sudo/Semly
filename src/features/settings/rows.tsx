import { Switch, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { select } from '@/ui/haptics';
import { Icon, type IconName } from '@/ui/icons';
import { Pressy } from '@/ui/motion';
import { Text } from '@/ui/Text';

/** A titled block of settings. */
export function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Text variant="title" accessibilityRole="header" style={{ paddingHorizontal: 4 }}>{title}</Text>
      <View style={{ backgroundColor: colors.surface, borderRadius: 24, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

type RowProps = { icon: IconName; title: string; body?: string; first?: boolean; right?: React.ReactNode; onPress?: () => void; children?: React.ReactNode };

export function Row({ icon, title, body, first, right, onPress, children }: RowProps) {
  const inner = (
    <View style={{ borderTopWidth: first ? 0 : 1, borderTopColor: '#ECECEA', padding: 16, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 40 }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={19} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={{ fontSize: 16, lineHeight: 21, fontFamily: font.semibold, letterSpacing: -0.2 }}>{title}</Text>
          {body ? <Text variant="sub" style={{ fontSize: 14, lineHeight: 19 }}>{body}</Text> : null}
        </View>
        {right ?? (onPress ? <Icon name="chevron" size={16} color={colors.ash} /> : null)}
      </View>
      {children}
    </View>
  );
  return onPress ? <Pressy scaleTo={0.985} accessibilityRole="button" accessibilityLabel={title} onPress={onPress}>{inner}</Pressy> : inner;
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      onValueChange={(v) => {
        select();
        onChange(v);
      }}
      trackColor={{ true: colors.ink, false: colors.mist }}
      thumbColor={colors.surface}
      {...({ activeThumbColor: colors.surface } as object)}
    />
  );
}

/** Two to four choices side by side; the picked one is black. */
export function Segments<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', backgroundColor: colors.chip, borderRadius: 22, padding: 4 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressy
            key={o.value}
            haptic={false}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            accessibilityState={{ checked: on }}
            onPress={() => {
              if (on) return;
              select();
              onChange(o.value);
            }}
            outerStyle={{ flex: 1 }}
            style={{ minHeight: 40, borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, backgroundColor: on ? colors.ink : 'transparent' }}
          >
            <Text style={{ fontSize: 13, fontFamily: font.semibold, color: on ? colors.inkText : colors.ink }}>{o.label}</Text>
          </Pressy>
        );
      })}
    </View>
  );
}
