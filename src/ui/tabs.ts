import type { IconName } from './icons';

export type TabName = 'index' | 'semester' | 'vault' | 'study' | 'settings';

export const TABS: { name: TabName; label: string; icon: IconName; href: string }[] = [
  { name: 'index', label: 'Today', icon: 'today', href: '/' },
  { name: 'semester', label: 'Semester', icon: 'semester', href: '/semester' },
  { name: 'vault', label: 'Vault', icon: 'vault', href: '/vault' },
  { name: 'study', label: 'Study', icon: 'tutor', href: '/study' },
  { name: 'settings', label: 'Settings', icon: 'settings', href: '/settings' },
];

export function tabForPath(path: string): TabName {
  const seg = path.split('/').filter(Boolean)[0];
  return (TABS.find((t) => t.name === seg)?.name ?? 'index') as TabName;
}
