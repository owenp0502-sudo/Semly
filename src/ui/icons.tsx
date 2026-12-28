import Svg, { Circle, Path } from 'react-native-svg';

export type IconName = 'today' | 'semester' | 'vault' | 'ask' | 'tutor' | 'plus' | 'close' | 'back' | 'check' | 'camera' | 'file' | 'text' | 'calendar' | 'chevron' | 'search' | 'trash' | 'settings' | 'trend' | 'target' | 'award' | 'leaf' | 'book' | 'flag' | 'briefcase' | 'bulb' | 'bell' | 'school' | 'spark' | 'user' | 'download' | 'phone' | 'signout' | 'expand' | 'minus' | 'move' | 'up' | 'upload' | 'home' | 'more' | 'edit';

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
  settings: <><Path d="M4 7.5h8M17.5 7.5H20M4 16.5h2.5M12 16.5h8" /><Circle cx="14.7" cy="7.5" r="2.7" /><Circle cx="9.3" cy="16.5" r="2.7" /></>,
  trend: <Path d="M3.5 17.5 9 12l3.5 3.5 8-8M15 7.5h5.5V13" />,
  target: <><Circle cx="12" cy="12" r="8.5" /><Circle cx="12" cy="12" r="4.5" /><Circle cx="12" cy="12" r="0.8" /></>,
  award: <><Circle cx="12" cy="9" r="5.5" /><Path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7" /></>,
  leaf: <><Path d="M5 19c0-8 5-13.5 15-14-0.5 10-6 15-14 15" /><Path d="M5 19 13 11" /></>,
  book: <><Path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" /><Path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5" /></>,
  flag: <><Path d="M5 21V4" /><Path d="M5 4.5h12l-2.5 4 2.5 4H5" /></>,
  briefcase: <><Path d="M3.5 8.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" /><Path d="M9 6.5V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v1.5M3.5 12.5h17" /></>,
  bulb: <><Path d="M9 17.5h6M10 21h4" /><Path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" /></>,
  bell: <><Path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" /><Path d="M10 21h4" /></>,
  school: <><Path d="M3 10 12 4.5 21 10" /><Path d="M5 10v9M19 10v9M9.5 19v-5h5v5M3 19.5h18" /></>,
  spark: <Path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />,
  user: <><Circle cx="12" cy="8.5" r="4" /><Path d="M4.5 20c.8-3.8 3.7-5.5 7.5-5.5s6.7 1.7 7.5 5.5" /></>,
  download: <Path d="M12 4v11M7.5 11 12 15.5 16.5 11M4.5 19.5h15" />,
  phone: <><Path d="M7.5 3h9a1.5 1.5 0 0 1 1.5 1.5v15a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5v-15A1.5 1.5 0 0 1 7.5 3z" /><Path d="M10.5 18h3" /></>,
  signout: <Path d="M14 4.5H6A1.5 1.5 0 0 0 4.5 6v12A1.5 1.5 0 0 0 6 19.5h8M10 12h10M16.5 8.5 20 12l-3.5 3.5" />,
  expand: <Path d="M14 4.5h5.5V10M10 19.5H4.5V14M19.5 4.5 13.5 10.5M4.5 19.5l6-6" />,
  move: <Path d="M3.5 18V6.5A1.5 1.5 0 0 1 5 5h4.2l2 2.5H19a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18ZM9 13.5h6M12.8 11.2l2.3 2.3-2.3 2.3" />,
  upload: <Path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9M4.5 15v3A1.5 1.5 0 0 0 6 19.5h12a1.5 1.5 0 0 0 1.5-1.5v-3" />,
  up: <Path d="M12 19V5.5M6 11.5l6-6 6 6" />,
  home: <Path d="M4 11 12 4.5 20 11v7.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5zM9.5 20v-5.5h5V20" />,
  more: <><Circle cx="5.5" cy="12" r="0.9" /><Circle cx="12" cy="12" r="0.9" /><Circle cx="18.5" cy="12" r="0.9" /></>,
  edit: <Path d="M4.5 19.5h4L19 9l-4-4L4.5 15.5zM12.5 7.5l4 4" />,
  minus: <Path d="M5 12h14" />,
  trash: <Path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />,
};

export function Icon({ name, size = 20, color = '#000000', strokeWidth = 1.8 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" accessible={false}>
      {paths[name]}
    </Svg>
  );
}
