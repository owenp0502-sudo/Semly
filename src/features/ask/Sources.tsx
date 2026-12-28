import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { colors, font } from '@/theme/tokens';
import { select } from '@/ui/haptics';
import { Icon } from '@/ui/icons';
import { Rise } from '@/ui/motion';
import { Text } from '@/ui/Text';
import type { Cite } from '../../../supabase/functions/_shared/grounded';

type Group = Cite & { quotes: string[] };

export const citeLabel = (c: Cite) => (c.kind === 'page' ? `${c.title}${c.page ? `, p. ${c.page}` : ''}` : c.kind === 'deadline' ? `Deadlines from ${c.title}` : `Grading from ${c.title}`);

/** One entry per place, however many sentences leaned on it. */
export function groupCites(cites: Cite[]): Group[] {
  const out = new Map<string, Group>();
  for (const c of cites) {
    const key = [c.kind, c.fileId ?? c.classId, c.title, c.page].join('|');
    const old = out.get(key);
    if (!old) out.set(key, { ...c, quotes: [c.quote] });
    else if (!old.quotes.includes(c.quote)) old.quotes.push(c.quote);
  }
  return [...out.values()];
}

function open(c: Cite) {
  if (c.kind === 'page' && c.fileId) router.push(`/file/${c.fileId}${c.page ? `?page=${c.page}` : ''}`);
  else if (c.classId) router.push(`/class/${c.classId}`);
  else if (c.fileId) router.push(`/file/${c.fileId}`);
}

/** A small line under an answer naming everything it came from. It stays out of the way until it's tapped. */
export function Sources({ cites, removed = 0, onOpen }: { cites: Cite[]; removed?: number; onOpen?: () => void }) {
  const [shown, setShown] = useState(false);
  const groups = groupCites(cites);
  if (!groups.length) return null;
  const names = groups.length > 2 ? `${citeLabel(groups[0])} and ${groups.length - 1} more` : groups.map(citeLabel).join(' and ');
  return (
    <View style={{ gap: 6, alignItems: 'flex-start', maxWidth: '100%' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Sources: ${groups.map(citeLabel).join('; ')}`} accessibilityState={{ expanded: shown }} hitSlop={{ top: 8, bottom: 8, left: 4, right: 12 }} onPress={() => { select(); if (!shown) onOpen?.(); setShown((s) => !s); }}
        style={{ minHeight: 28, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="file" size={13} color={colors.ash} />
        <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 13, lineHeight: 18, color: colors.ash }}>{names}</Text>
        <View style={{ transform: [{ rotate: shown ? '-90deg' : '90deg' }] }}><Icon name="chevron" size={11} color={colors.ash} /></View>
      </Pressable>
      {shown ? (
        <Rise distance={6} style={{ alignSelf: 'stretch', backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' }}>
          {groups.map((g, k) => (
            <Pressable key={k} accessibilityRole="button" accessibilityLabel={`Open ${citeLabel(g)}`} onPress={() => open(g)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 16, borderTopWidth: k ? 1 : 0, borderTopColor: '#ECECEA' }}>
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <Text style={{ fontSize: 13, lineHeight: 18, fontFamily: font.semibold }}>{citeLabel(g)}</Text>
                {g.quotes.map((q) => <Text key={q} variant="sub" style={{ fontSize: 13, lineHeight: 19 }}>“{q}”</Text>)}
              </View>
              <Icon name="chevron" size={14} color={colors.ash} />
            </Pressable>
          ))}
          {removed ? <Text variant="sub" style={{ fontSize: 13, lineHeight: 18, paddingVertical: 12, paddingHorizontal: 16, borderTopWidth: 1, borderTopColor: '#ECECEA' }}>Left out {removed === 1 ? 'one sentence' : `${removed} sentences`} your files didn’t back up.</Text> : null}
        </Rise>
      ) : null}
    </View>
  );
}
