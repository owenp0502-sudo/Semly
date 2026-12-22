import { useState } from 'react';
import { TextInput, View } from 'react-native';
import type { Profile, ProfileUpdate } from '@/lib/types';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Rise } from '@/ui/motion';
import { Text } from '@/ui/Text';

type Fields = 'name' | 'school' | 'year' | 'major';
const FIELDS: { key: Fields; label: string }[] = [
  { key: 'name', label: 'First name' },
  { key: 'school', label: 'School' },
  { key: 'year', label: 'Year' },
  { key: 'major', label: 'Major' },
];

/** The black card at the top of Settings: who you are, editable in place. */
export function ProfileCard({ profile, email, onSave }: { profile: Profile | null; email: string | null; onSave: (p: ProfileUpdate) => Promise<boolean> }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<Record<Fields, string>>({ name: '', school: '', year: '', major: '' });
  const name = profile?.name?.trim() || 'You';
  const meta = [profile?.school, profile?.year, profile?.major].filter(Boolean).join(', ');

  function start() {
    setDraft({ name: profile?.name ?? '', school: profile?.school ?? '', year: profile?.year ?? '', major: profile?.major ?? '' });
    setEditing(true);
  }
  async function save() {
    setSaving(true);
    const clean = Object.fromEntries(FIELDS.map((f) => [f.key, draft[f.key].trim() || null])) as ProfileUpdate;
    const ok = await onSave(clean);
    setSaving(false);
    if (ok) setEditing(false);
  }

  return (
    <View style={{ backgroundColor: colors.ink, borderRadius: 30, padding: 22, gap: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: colors.inkText, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.bold, fontSize: 26, lineHeight: 30, letterSpacing: -0.8 }}>{name[0].toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <Text numberOfLines={1} style={{ color: colors.inkText, fontFamily: font.bold, fontSize: 24, lineHeight: 28, letterSpacing: -0.8 }}>{name}</Text>
          {email ? <Text numberOfLines={1} style={{ color: colors.inkMuted, fontSize: 14 }}>{email}</Text> : null}
        </View>
      </View>
      {editing ? (
        <Rise style={{ gap: 14 }}>
          {FIELDS.map((f) => (
            <View key={f.key} style={{ gap: 4 }}>
              <Text style={{ color: colors.inkMuted, fontSize: 13 }}>{f.label}</Text>
              <TextInput
                accessibilityLabel={f.label}
                value={draft[f.key]}
                onChangeText={(v) => setDraft((d) => ({ ...d, [f.key]: v }))}
                style={{ minHeight: 46, borderRadius: 14, paddingHorizontal: 14, backgroundColor: '#262625', color: colors.inkText, fontSize: 16, fontFamily: font.medium }}
              />
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
            <Button label={saving ? 'Saving…' : 'Save'} variant="inverse" disabled={saving} onPress={save} style={{ flex: 1 }} />
            <Button label="Cancel" variant="inverse" textColor={colors.inkText} onPress={() => setEditing(false)} style={{ flex: 1, backgroundColor: '#262625', borderColor: '#262625' }} />
          </View>
        </Rise>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ flex: 1, color: colors.inkMuted, fontSize: 14, lineHeight: 20 }}>{meta || 'Add your school and major.'}</Text>
          <Button label="Edit" variant="inverse" onPress={start} style={{ minHeight: 42, paddingHorizontal: 20 }} />
        </View>
      )}
    </View>
  );
}
