import Svg, { Circle, Path } from 'react-native-svg';

export type IconName = 'today' | 'semester' | 'vault' | 'ask' | 'tutor' | 'plus' | 'close' | 'back' | 'check' | 'camera' | 'file' | 'text' | 'calendar' | 'chevron' | 'search' | 'trash' | 'settings';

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
  camera: <><Path d="M4 8.5a2 2 0 0 1 2-2h2l1.5-2h5L16 6.5h2a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /><Circle cx="12" cy="13" r="3.5" /></>,
  file: <><Path d="M7 3h7l5 5v13H7z" /><Path d="M14 3v5h5" /></>,
  text: <Path d="M5 6h14M5 11h14M5 16h9" />,
  calendar: <><Path d="M4 6.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /><Path d="M4 10h16M8.5 2.5v4M15.5 2.5v4" /></>,
  chevron: <Path d="m9 6 6 6-6 6" />,
  search: <><Circle cx="11" cy="11" r="6.5" /><Path d="m16 16 4.5 4.5" /></>,
  settings: <><Circle cx="12" cy="12" r="3" /><Path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></>,
  trash: <Path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />,
};

export function Icon({ name, size = 20, color = '#000000', strokeWidth = 1.8 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" accessible={false}>
      {paths[name]}
    </Svg>
  );
}
