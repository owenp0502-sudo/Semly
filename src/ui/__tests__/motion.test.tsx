import { AccessibilityInfo, Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { tap } from '../haptics';
import { Pressy, Rise, __resetMotionCache } from '../motion';
import { RulerStrip } from '../RulerStrip';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.reject(new Error('no vibration'))),
  selectionAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success' },
}));

beforeEach(() => __resetMotionCache());

test('with reduce motion on, risen content shows at full opacity', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await render(<Rise testID="rise"><Text>Hello</Text></Rise>);
  await screen.findByText('Hello');
  await new Promise((r) => setTimeout(r, 0));
  expect(screen.getByTestId('rise')).toHaveStyle({ opacity: 1 });
});

test('a haptic that fails never throws', async () => {
  await expect(tap()).resolves.toBeUndefined();
  expect(Haptics.impactAsync).toHaveBeenCalled();
});

test('Pressy keeps its accessible name and calls onPress', async () => {
  const onPress = jest.fn();
  await render(<Pressy accessibilityRole="button" accessibilityLabel="Go" onPress={onPress}><Text>Go</Text></Pressy>);
  await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
  expect(onPress).toHaveBeenCalled();
});

test('the ruler strip fills the first N weeks', async () => {
  await render(<RulerStrip weeks={[1, 2, 1, 3, 1]} filled={3} />);
  expect(screen.getByTestId('strip-mark-2-0', { includeHiddenElements: true })).toHaveStyle({ backgroundColor: '#000000' });
  expect(screen.getByTestId('strip-mark-3-0', { includeHiddenElements: true })).toHaveStyle({ backgroundColor: '#CBCBC8' });
});

test('on a dark card the filled weeks are white', async () => {
  await render(<RulerStrip weeks={[1, 1]} filled={1} dark />);
  expect(screen.getByTestId('strip-mark-0-0', { includeHiddenElements: true })).toHaveStyle({ backgroundColor: '#FFFFFF' });
});
