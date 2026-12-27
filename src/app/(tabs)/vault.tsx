import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { GraphCard } from '@/features/vault/GraphCard';
import { filterFiles, FOLDERS } from '@/features/vault/model';
import { useVaultEditor } from '@/features/vault/useVaultEditor';
import { useVault, type VaultFile } from '@/features/vault/useVault';
import { VaultList } from '@/features/vault/VaultList';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons';
import { Rise } from '@/ui/motion';
import { Screen } from '@/ui/Screen';
import { PageSkeleton } from '@/ui/Skeleton';
import { Decor, GhostBox, GhostLine } from '@/ui/Ghost';
import { Text } from '@/ui/Text';

export default function Vault() {
  const v = useVault();
  const editor = useVaultEditor({ classes: v.classes, files: v.files, onChanged: () => v.refresh() });
  const [query, setQuery] = useState('');
  const [typing, setTyping] = useState(false);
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
        <Rise style={{ gap: 14 }}>
          <GraphCard classes={v.classes} files={[]} onOpen={open} onEdit={editor.edit} />
          <View style={{ gap: 12, paddingHorizontal: 4 }}>
            <Text style={{ fontSize: 15, lineHeight: 22, maxWidth: 560 }}>Each class becomes a circle and each file a dot around it. Semly sorts everything you add into these folders, and you can rename, move or delete anything.</Text>
            <Button label="Add something" onPress={() => router.push('/add')} style={{ alignSelf: 'flex-start' }} />
          </View>
        </Rise>
        <Rise delay={120} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {FOLDERS.map((f) => (
            <View key={f.key} style={{ flexBasis: '46%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: 24, padding: 18, gap: 18 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Icon name="vault" size={20} />
                <Text style={{ flex: 1, fontFamily: font.semibold, fontSize: 15, letterSpacing: -0.2 }}>{f.label}</Text>
              </View>
              <Decor style={{ gap: 9 }}>
                {[0, 1].map((k) => (
                  <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: k ? 0.5 : 1 }}>
                    <GhostBox style={{ width: 18, height: 22, borderRadius: 4 }} />
                    <GhostLine width={k ? '45%' : '65%'} />
                  </View>
                ))}
              </Decor>
            </View>
          ))}
        </Rise>
      </Screen>
    );

  const q = query.trim();
  const match = q ? new Set(filterFiles(v.files, v.classes, q).map((f) => f.id)) : null;

  return (
    <Screen title="Vault" subtitle={`${v.files.length} ${v.files.length === 1 ? 'file' : 'files'} across ${v.classes.length} ${v.classes.length === 1 ? 'class' : 'classes'}`} right={add}>
      <Rise>
        <GraphCard classes={v.classes} files={v.files} match={match} onOpen={open} onEdit={editor.edit} />
      </Rise>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: 24, paddingHorizontal: 16, minHeight: 48, borderWidth: 2, borderColor: typing ? colors.ink : colors.surface }}>
        <View style={{ width: 18, flexShrink: 0 }}><Icon name="search" size={18} color={colors.ash} /></View>
        <TextInput accessibilityLabel="Search your vault" value={query} onChangeText={setQuery} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} placeholder="Search files and topics" placeholderTextColor={colors.ash}
          style={{ flex: 1, minWidth: 0, minHeight: 44, fontSize: 16, fontFamily: font.regular, color: colors.ink, outlineStyle: 'none' } as object} />
      </View>
      <VaultList classes={v.classes} files={v.files} query={query} onOpen={open} onMove={editor.move} onAccept={editor.accept} onEdit={editor.edit} onEditClass={editor.editClass} onEditFolder={editor.editFolder} />
      {editor.sheet}
    </Screen>
  );
}
