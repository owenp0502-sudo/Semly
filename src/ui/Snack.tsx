import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { colors, font } from '@/theme/tokens';
import { Rise } from './motion';
import { TAB_BAR } from './TabBar';
import { Text } from './Text';
import { useLayout } from './useLayout';

type Snack = { id: number; text: string; action?: { label: string; onPress: () => void } };
type Show = (text: string, action?: Snack['action']) => void;

const Ctx = createContext<Show>(() => {});
export const useSnack = () => useContext(Ctx);

/** A small bar that confirms what just happened, with an optional undo. Goes away by itself. */
export function SnackProvider({ children }: { children: React.ReactNode }) {
  const [snack, setSnack] = useState<Snack | null>(null);
  const n = useRef(0);
  const { wide } = useLayout();
  const inset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const show = useCallback<Show>((text, action) => setSnack({ id: ++n.current, text, action }), []);

  useEffect(() => {
    if (!snack) return;
    const t = setTimeout(() => setSnack(null), 5000);
    return () => clearTimeout(t);
  }, [snack]);

  return (
    <Ctx.Provider value={show}>
      {children}
      {snack ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: wide ? 28 : Math.max(TAB_BAR.gap, inset) + TAB_BAR.height + 12, alignItems: 'center' }}>
          <Rise key={snack.id} distance={10} style={{ maxWidth: 440, width: '100%' }}>
            <View accessibilityRole="alert" style={{ minHeight: 52, borderRadius: 26, backgroundColor: '#1E1E1D', paddingLeft: 20, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text numberOfLines={2} style={{ flex: 1, color: colors.inkText, fontSize: 14, fontFamily: font.medium }}>{snack.text}</Text>
              {snack.action ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={snack.action.label}
                  onPress={() => {
                    snack.action!.onPress();
                    setSnack(null);
                  }}
                  style={{ minHeight: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: 'center', backgroundColor: colors.inkText }}
                >
                  <Text style={{ fontSize: 14, fontFamily: font.semibold }}>{snack.action.label}</Text>
                </Pressable>
              ) : null}
            </View>
          </Rise>
        </View>
      ) : null}
    </Ctx.Provider>
  );
}
