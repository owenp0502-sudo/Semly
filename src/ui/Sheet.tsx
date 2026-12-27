import { Modal, Pressable, ScrollView, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font } from '@/theme/tokens';
import { select } from './haptics';
import { Icon, type IconName } from './icons';
import { Rise } from './motion';
import { Text } from './Text';
import { useLayout } from './useLayout';

/** A panel that rises from the bottom on phones and sits in the middle on wide screens. */
export function Sheet({ title, sub, onClose, children, footer }: { title: string; sub?: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { wide } = useLayout();
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: wide ? 'center' : 'flex-end', alignItems: 'center' }}>
        <Pressable accessibilityLabel="Close without saving" onPress={onClose} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' }} />
        <Rise distance={24} style={{ width: '100%', maxWidth: 520, maxHeight: '90%' }}>
          <View accessibilityViewIsModal style={{ maxHeight: '100%', backgroundColor: colors.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32, borderBottomLeftRadius: wide ? 32 : 0, borderBottomRightRadius: wide ? 32 : 0, overflow: 'hidden' }}>
            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ padding: 22, paddingBottom: footer ? 12 : 22 + insets.bottom, gap: 20 }} keyboardShouldPersistTaps="handled">
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                  <Text accessibilityRole="header" numberOfLines={3} style={{ fontFamily: font.bold, fontSize: 24, lineHeight: 28, letterSpacing: -0.8 }}>{title}</Text>
                  {sub ? <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>{sub}</Text> : null}
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Cancel" onPress={onClose} style={{ width: 44, height: 44, marginTop: -8, marginRight: -8, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="close" size={20} />
                </Pressable>
              </View>
              {children}
            </ScrollView>
            {footer ? <View style={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: 20 + insets.bottom, gap: 8 }}>{footer}</View> : null}
          </View>
        </Rise>
      </View>
    </Modal>
  );
}

export const fieldStyle = { minHeight: 46, minWidth: 0, borderRadius: 14, paddingHorizontal: 14, backgroundColor: colors.chip, fontSize: 16, fontFamily: font.medium, color: colors.ink } as const;

export function Field({ label, style, ...rest }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 8 }}>
      <Text variant="label">{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.ash} {...rest} style={[fieldStyle, style]} />
    </View>
  );
}

/** One choice among several. */
export function Choice({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked: on }} onPress={() => { select(); onPress(); }}
      style={{ minHeight: 42, maxWidth: '100%', paddingHorizontal: 15, borderRadius: 21, justifyContent: 'center', backgroundColor: on ? colors.ink : colors.chip }}>
      <Text numberOfLines={1} style={{ fontSize: 14, fontFamily: font.semibold, color: on ? colors.inkText : colors.ink }}>{label}</Text>
    </Pressable>
  );
}

export function Choices({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Text variant="label">{label}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
    </View>
  );
}

/** A tappable line in a sheet. */
export function SheetRow({ icon, label, note, onPress }: { icon: IconName; label: string; note?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { select(); onPress(); }} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={18} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontSize: 16, fontFamily: font.semibold }}>{label}</Text>
        {note ? <Text variant="sub" numberOfLines={2}>{note}</Text> : null}
      </View>
    </Pressable>
  );
}
