import { requestPushIfPossible } from '../pushPreference';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1';

test('iPhone Safari outside the Home Screen needs the Home Screen', async () => {
  const env = { platform: 'web', navigator: { userAgent: IPHONE, standalone: false }, Notification: { requestPermission: jest.fn() } };
  await expect(requestPushIfPossible(env)).resolves.toBe('needs_home_screen');
  expect(env.Notification.requestPermission).not.toHaveBeenCalled();
});

test('no Notification API means unsupported', async () => {
  await expect(requestPushIfPossible({ platform: 'web', navigator: { userAgent: 'Mozilla/5.0 (X11; Linux)' } })).resolves.toBe('unsupported');
});

test('a throwing permission prompt never throws', async () => {
  const env = { platform: 'web', navigator: { userAgent: 'Mozilla/5.0 (X11; Linux)' }, Notification: { requestPermission: () => Promise.reject(new Error('blocked')) } };
  await expect(requestPushIfPossible(env)).resolves.toBe('denied');
});

test('granted passes through', async () => {
  const env = { platform: 'web', navigator: { userAgent: 'Mozilla/5.0 (X11; Linux)' }, Notification: { requestPermission: () => Promise.resolve('granted') } };
  await expect(requestPushIfPossible(env)).resolves.toBe('granted');
});
