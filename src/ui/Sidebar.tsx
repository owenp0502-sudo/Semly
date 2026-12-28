import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { AI_NAME } from '@/features/ask/ai';
import { readCache, writeCache } from '@/lib/screenCache';
import { supabase } from '@/lib/supabase';
import { colors, font } from '@/theme/tokens';
import { AppMenu } from './AppMenu';
import { Icon, type IconName } from './icons';
import { TABS, tabForPath } from './tabs';
import { Text } from './Text';

type Cls = { id: string; code: string | null; name: string };
export const SIDEBAR = 244;

type Hover = { pressed: boolean; hovered?: boolean };
function Item({ icon, label, on, onPress, role = 'tab' }: { icon?: IconName; label: string; on: boolean; onPress: () => void; role?: 'tab' | 'link' }) {
  return (
    <Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress}
      style={(s) => ({ minHeight: icon ? 42 : 36, paddingHorizontal: 12, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: on ? (icon ? colors.ink : colors.chip) : (s as Hover).hovered ? colors.chip : 'transparent' })}>
      {icon ? <Icon name={icon} size={18} color={on ? colors.inkText : colors.ink} /> : null}
      <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, fontFamily: on ? font.semibold : font.medium, fontSize: icon ? 15 : 14, color: icon && on ? colors.inkText : colors.ink }}>{label}</Text>
    </Pressable>
  );
}

/** The left side of every page on a computer: where things are, and each class one click away. */
export function Sidebar({ path, onGo }: { path: string; onGo: (href: string) => void }) {
  const [classes, setClasses] = useState<Cls[]>(readCache<Cls[]>('sidebar') ?? []);
  useEffect(() => {
    let live = true;
    // Looked up again as pages change, so a class added or renamed shows up without a reload
    supabase.from('classes').select('id, code, name').order('code').then(({ data, error }) => {
      if (error || !live) return;
      writeCache('sidebar', data);
      setClasses((data as Cls[]) ?? []);
    });
    return () => { live = false; };
  }, [path]);
  const active = tabForPath(path);
  return (
    <View style={{ width: SIDEBAR, backgroundColor: colors.surface, borderRightWidth: 1, borderRightColor: '#E9E9E7', paddingTop: 22, paddingHorizontal: 14, gap: 22 }}>
      <View style={{ paddingHorizontal: 6 }}><AppMenu /></View>
      <View style={{ gap: 3 }}>
        <View accessibilityRole="tablist" style={{ gap: 3 }}>
          {TABS.map((t) => <Item key={t.name} icon={t.icon} label={t.label} on={t.name === active} onPress={() => onGo(t.href)} />)}
        </View>
        <Item role="link" icon="ask" label={`Ask ${AI_NAME}`} on={path === '/ask'} onPress={() => onGo('/ask')} />
      </View>
      {classes.length ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 2, paddingBottom: 20 }}>
          <Text variant="sub" style={{ paddingHorizontal: 12, paddingBottom: 6 }}>Classes</Text>
          {classes.map((c) => <Item key={c.id} role="link" label={c.code ?? c.name} on={path === `/class/${c.id}`} onPress={() => onGo(`/class/${c.id}`)} />)}
        </ScrollView>
      ) : null}
    </View>
  );
}
