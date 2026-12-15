import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { useLayout } from './useLayout';

type Props = { title: string; subtitle?: string; right?: React.ReactNode; children?: React.ReactNode };

export function Screen({ title, subtitle, right, children }: Props) {
  const { wide } = useLayout();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingTop: (wide ? 40 : 56) + insets.top,
        paddingHorizontal: wide ? 32 : 16,
        paddingBottom: wide ? 48 : 112 + insets.bottom,
        gap: 22,
        width: '100%',
        maxWidth: wide ? 1120 : undefined,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, paddingHorizontal: 4 }}>
        <View style={{ flex: 1, gap: 10 }}>
          {subtitle ? <Text variant="sub">{subtitle}</Text> : null}
          <Text variant="h1" accessibilityRole="header" style={wide ? { fontSize: 48, lineHeight: 50, letterSpacing: -2 } : undefined}>{title}</Text>
        </View>
        {right}
      </View>
      {children}
    </ScrollView>
  );
}
