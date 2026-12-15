import Svg, { Circle, Path } from 'react-native-svg';

export type IconName = 'today' | 'semester' | 'vault' | 'ask' | 'tutor' | 'plus' | 'close' | 'back' | 'check';

const paths: Record<IconName, React.ReactNode> = {
  today: <><Circle cx="12" cy="12" r="8.5" /><Path d="M12 7.5V12l3 2" /></>,
  semester: <Path d="M4 20V10M9 20V4M14 20v-7M19 20V8" />,
  vault: <><Path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" /></>,
  ask: <Path d="M20.5 12a8.5 8.5 0 0 1-12.3 7.6L3.5 21l1.4-4.6A8.5 8.5 0 1 1 20.5 12z" />,
  tutor: <><Path d="M3 9.5 12 5l9 4.5-9 4.5z" /><Path d="M7 11.5V16c1.5 1.4 3.2 2 5 2s3.5-.6 5-2v-4.5" /></>,
  plus: <Path d="M12 5v14M5 12h14" />,
  close: <Path d="M6 6l12 12M18 6 6 18" />,
  back: <Path d="m15 6-6 6 6 6" />,
  check: <Path d="m5 12.5 4.5 4.5L19 7.5" />,
};

export function Icon({ name, size = 20, color = '#000000', strokeWidth = 1.8 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" accessible={false}>
      {paths[name]}
    </Svg>
  );
}
