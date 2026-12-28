import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AI_NAME } from '@/features/ask/ai';
import { useAuth } from '@/features/auth/AuthProvider';
import { PLANS } from '@/features/plans/plans';
import { supabase } from '@/lib/supabase';
import { colors, font } from '@/theme/tokens';
import { select } from './haptics';
import { Icon, type IconName } from './icons';
import { Logo } from './Logo';
import { Rise } from './motion';
import { Text } from './Text';
import { useLayout } from './useLayout';

/** The logo in the top corner. Tapping it opens the menu, which is where Settings lives. */
export function AppMenu() {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const { wide } = useLayout();
  const { profile, session } = useAuth();

  const go = (path: string) => () => { setOpen(false); router.push(path as never); };
  const rows: { icon: IconName; label: string; note?: string; onPress: () => void }[] = [
    { icon: 'settings', label: 'Settings', onPress: go('/settings') },
    { icon: 'award', label: 'Plans', note: PLANS[profile?.plan ?? 'free'].name, onPress: go('/upgrade') },
    { icon: 'ask', label: `Ask ${AI_NAME}`, onPress: go('/ask') },
    { icon: 'upload', label: 'Upload a file', onPress: go('/add') },
    { icon: 'signout', label: 'Sign out', onPress: async () => { setOpen(false); await supabase.auth.signOut(); router.replace('/sign-in'); } },
  ];

  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Semly menu" accessibilityState={{ expanded: open }} onPress={() => { select(); setOpen(true); }}
        style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}>
        <Logo />
        <View style={{ transform: [{ rotate: '90deg' }] }}><Icon name="chevron" size={14} strokeWidth={2.4} color={colors.ash} /></View>
      </Pressable>
      {open ? (
        <Modal visible transparent animationType="none" onRequestClose={() => setOpen(false)}>
          <Pressable accessibilityLabel="Close menu" onPress={() => setOpen(false)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: wide ? 'transparent' : 'rgba(0,0,0,0.18)' }} />
          <Rise distance={-8} style={{ position: 'absolute', top: insets.top + (wide ? 74 : 66), left: 12, width: 276 }}>
            <View accessibilityViewIsModal style={{ backgroundColor: colors.surface, borderRadius: 26, padding: 8, shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 30, shadowOffset: { width: 0, height: 14 }, elevation: 16 }}>
              <View style={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12, gap: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: 16 }}>{profile?.name || 'Your account'}</Text>
                {session?.user.email ? <Text variant="sub" numberOfLines={1}>{session.user.email}</Text> : null}
              </View>
              {rows.map((r) => (
                <Pressable key={r.label} accessibilityRole="menuitem" accessibilityLabel={r.label} onPress={() => { select(); r.onPress(); }}
                  style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ minHeight: wide ? 42 : 48, borderRadius: 18, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: pressed || hovered ? colors.chip : 'transparent' })}>
                  <Icon name={r.icon} size={19} />
                  <Text style={{ flex: 1, fontSize: 16, fontFamily: font.medium }}>{r.label}</Text>
                  {r.note ? <Text variant="sub">{r.note}</Text> : null}
                </Pressable>
              ))}
            </View>
          </Rise>
        </Modal>
      ) : null}
    </>
  );
}
