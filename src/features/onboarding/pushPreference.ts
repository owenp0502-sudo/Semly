import { Platform } from 'react-native';

export type PushResult = 'granted' | 'denied' | 'unsupported' | 'needs_home_screen';

type Env = {
  platform: string;
  navigator?: { userAgent?: string; standalone?: boolean };
  Notification?: { requestPermission: () => Promise<string> };
  matchStandalone?: boolean;
};

function currentEnv(): Env {
  const g = globalThis as unknown as { navigator?: Env['navigator']; Notification?: Env['Notification']; matchMedia?: (q: string) => { matches: boolean } };
  return {
    platform: Platform.OS,
    navigator: g.navigator,
    Notification: g.Notification,
    matchStandalone: g.matchMedia?.('(display-mode: standalone)').matches,
  };
}

/** Asks for notification permission where the browser allows it. Never throws. */
export async function requestPushIfPossible(env: Env = currentEnv()): Promise<PushResult> {
  try {
    if (env.platform !== 'web') return 'unsupported'; // native push ships with the store apps
    const ua = env.navigator?.userAgent ?? '';
    const isIOS = /iPhone|iPad|iPod/.test(ua);
    const standalone = env.navigator?.standalone === true || env.matchStandalone === true;
    if (isIOS && !standalone) return 'needs_home_screen';
    if (!env.Notification?.requestPermission) return 'unsupported';
    const r = await env.Notification.requestPermission();
    return r === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}
