import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppMenu } from './AppMenu';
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
        paddingTop: (wide ? 36 : 14) + insets.top,
        paddingHorizontal: wide ? 36 : 16,
        paddingBottom: wide ? 48 : 112 + insets.bottom,
        gap: 22,
        width: '100%',
        maxWidth: wide ? 1360 : undefined,
        alignSelf: 'center',
      }}
    >
      {wide ? null : (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <AppMenu />
          {right}
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, paddingHorizontal: 4 }}>
        <View style={{ flex: 1, gap: wide ? 6 : 10 }}>
          {subtitle ? <Text variant="sub">{subtitle}</Text> : null}
          <Text variant="h1" accessibilityRole="header" style={wide ? { fontSize: 40, lineHeight: 44, letterSpacing: -1.6 } : undefined}>{title}</Text>
        </View>
        {wide ? right : null}
      </View>
      {children}
    </ScrollView>
  );
}
