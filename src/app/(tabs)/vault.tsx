import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { acceptClass } from '@/features/vault/fileActions';
import { useVault, type VaultFile } from '@/features/vault/useVault';
import { VaultGraph } from '@/features/vault/VaultGraph';
import { VaultList } from '@/features/vault/VaultList';
import { colors, font } from '@/theme/tokens';
import { EmptyState } from '@/ui/EmptyState';
import { Icon } from '@/ui/icons';
import { Rise } from '@/ui/motion';
import { Screen } from '@/ui/Screen';
import { PageSkeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';

export default function Vault() {
  const v = useVault();
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'list' | 'graph'>('list');
  const open = (f: VaultFile) => router.push(`/file/${f.id}`);

  const add = (
    <Pressable accessibilityRole="button" accessibilityLabel="Add to Semly" onPress={() => router.push('/add')}
      style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="plus" color={colors.inkText} strokeWidth={2} />
    </Pressable>
  );

  if (v.loading) return <Screen title="Vault"><PageSkeleton /></Screen>;
  if (!v.files.length)
    return (
      <Screen title="Vault" right={add}>
        <EmptyState title="Your vault is empty" body="Everything you add lands here, sorted by class: syllabi, lecture slides, notes and assignments." actionLabel="Add something" onAction={() => router.push('/add')} />
      </Screen>
    );

  return (
    <Screen title="Vault" subtitle={`${v.files.length} ${v.files.length === 1 ? 'file' : 'files'} across ${v.classes.length} ${v.classes.length === 1 ? 'class' : 'classes'}`} right={add}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: 24, paddingHorizontal: 16, minHeight: 48 }}>
          <View style={{ width: 18, flexShrink: 0 }}><Icon name="search" size={18} color={colors.ash} /></View>
          <TextInput accessibilityLabel="Search your vault" value={query} onChangeText={setQuery} placeholder="Search" placeholderTextColor={colors.ash}
            style={{ flex: 1, minWidth: 0, minHeight: 48, fontSize: 16, fontFamily: font.regular, color: colors.ink }} />
        </View>
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 24, padding: 4 }}>
          {(['list', 'graph'] as const).map((k) => (
            <Pressable key={k} accessibilityRole="tab" accessibilityLabel={k === 'list' ? 'List' : 'Graph'} accessibilityState={{ selected: view === k }} onPress={() => setView(k)}
              style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 20, justifyContent: 'center', backgroundColor: view === k ? colors.ink : 'transparent' }}>
              <Text style={{ fontSize: 13, fontFamily: font.semibold, color: view === k ? colors.inkText : colors.ink }}>{k === 'list' ? 'List' : 'Graph'}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Rise key={view}>
      {view === 'list' ? (
        <VaultList classes={v.classes} files={v.files} query={query} onOpen={open}
          onAccept={async (f, classId) => { await acceptClass(f.id, classId, f.doc_type); v.refresh(); }} />
      ) : (
        <VaultGraph classes={v.classes} files={v.files.filter((f) => !query.trim() || f.title.toLowerCase().includes(query.trim().toLowerCase()) || f.topics.some((t) => t.includes(query.trim().toLowerCase())))} onOpen={open} />
      )}
      </Rise>
    </Screen>
  );
}
