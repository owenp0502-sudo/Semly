import { Platform } from 'react-native';

type Env = { platform: string; ua: string; standalone: boolean };

function currentEnv(): Env {
  const g = globalThis as unknown as { navigator?: { userAgent?: string; standalone?: boolean }; matchMedia?: (q: string) => { matches: boolean } };
  return {
    platform: Platform.OS,
    ua: g.navigator?.userAgent ?? '',
    standalone: g.navigator?.standalone === true || !!g.matchMedia?.('(display-mode: standalone)').matches,
  };
}

/** How to put Semly on this phone's home screen, or null when it doesn't apply (a computer, a store app, already added). */
export function homeScreenSteps(env: Env = currentEnv()): string | null {
  if (env.platform !== 'web' || env.standalone) return null;
  if (/iPhone|iPad|iPod/.test(env.ua)) return 'In Safari, tap the Share button, then Add to Home Screen.';
  if (/Android/.test(env.ua)) return 'In Chrome, tap the three dots, then Add to Home screen.';
  return null;
}
