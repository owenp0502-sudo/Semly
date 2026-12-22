import { createElement } from 'react';
import { Platform, TextInput } from 'react-native';
import { colors, font } from '@/theme/tokens';

type Props = { label: string; value: string; onChange: (v: string) => void };

/** A date as YYYY-MM-DD. On the web this is the device's own date picker; elsewhere it is typed. */
export function DateField({ label, value, onChange }: Props) {
  if (Platform.OS === 'web') {
    return createElement('input', {
      type: 'date',
      'aria-label': label,
      value,
      onChange: (e: { target: { value: string } }) => onChange(e.target.value),
      style: {
        flex: 1, minWidth: 0, height: 46, boxSizing: 'border-box', padding: '0 14px', border: 'none', borderRadius: 14,
        backgroundColor: colors.chip, fontSize: 16, fontFamily: font.medium, color: colors.ink, WebkitAppearance: 'none',
      },
    });
  }
  return (
    <TextInput
      accessibilityLabel={label}
      value={value}
      onChangeText={onChange}
      placeholder="YYYY-MM-DD"
      placeholderTextColor={colors.ash}
      style={{ flex: 1, minHeight: 46, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.chip, fontSize: 16, fontFamily: font.medium, color: colors.ink }}
    />
  );
}
