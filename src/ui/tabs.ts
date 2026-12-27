import type { IconName } from './icons';

export type TabName = 'index' | 'semester' | 'vault' | 'study';

export const TABS: { name: TabName; label: string; icon: IconName; href: string }[] = [
  { name: 'index', label: 'Home', icon: 'home', href: '/' },
  { name: 'semester', label: 'Semester', icon: 'calendar', href: '/semester' },
  { name: 'vault', label: 'Vault', icon: 'vault', href: '/vault' },
  { name: 'study', label: 'Study', icon: 'tutor', href: '/study' },
];

/** The tab a path belongs to; null for pages reached from the menu, such as Settings. */
export function tabForPath(path: string): TabName | null {
  const seg = path.split('/').filter(Boolean)[0];
  return seg ? TABS.find((t) => t.name === seg)?.name ?? null : 'index';
}
