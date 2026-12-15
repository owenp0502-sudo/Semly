import { useWindowDimensions } from 'react-native';
import { breakpoints } from '@/theme/tokens';

export function layoutFor(width: number) {
  return { wide: width >= breakpoints.wide };
}

export function useLayout() {
  const { width } = useWindowDimensions();
  return layoutFor(width);
}
