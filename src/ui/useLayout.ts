import { useWindowDimensions } from 'react-native';
import { breakpoints } from '@/theme/tokens';

/** wide: a sidebar instead of the bottom bar. columns: room for two columns beside that sidebar. */
export function layoutFor(width: number) {
  return { wide: width >= breakpoints.wide, columns: width >= breakpoints.columns };
}

export function useLayout() {
  const { width } = useWindowDimensions();
  return layoutFor(width);
}
