import { View } from 'react-native';
import { useLayout } from './useLayout';

/** Two columns where there's room, one after the other where there isn't. */
export function Columns({ left, right, ratio = 1.55, gap = 22 }: { left: React.ReactNode; right: React.ReactNode; ratio?: number; gap?: number }) {
  const { columns } = useLayout();
  if (!columns) return <>{left}{right}</>;
  return (
    <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}>
      <View style={{ flex: ratio, minWidth: 0, gap }}>{left}</View>
      <View style={{ flex: 1, minWidth: 0, gap }}>{right}</View>
    </View>
  );
}
