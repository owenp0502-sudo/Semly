import { useState } from 'react';
import { View } from 'react-native';
import { Segments } from '@/features/settings/rows';
import type { PaidPlan, Plan } from '@/lib/types';
import { colors, font } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons';
import { Rise } from '@/ui/motion';
import { Text } from '@/ui/Text';
import { useLayout } from '@/ui/useLayout';
import { BADGE, COMPARE, leastSaving, PLANS, priceLines, RECOMMENDED, type Billing } from './plans';

type Props = {
  /** The plan the student is on, when signed in. */
  current?: Plan | null;
  /** The paid plan they picked while checkout is closed. */
  picked?: PaidPlan | null;
  onPick: (p: PaidPlan | null) => void;
  onFree?: () => void;
};

/** The three plans. Plus is the only black card, so the eye lands there first. */
export function PlanCards({ current, picked, onPick, onFree }: Props) {
  const { wide } = useLayout();
  const [billing, setBilling] = useState<Billing>('month');
  const order: Plan[] = wide ? ['free', 'plus', 'pro'] : ['plus', 'pro', 'free'];

  const card = (id: Plan, i: number) => {
    const p = PLANS[id];
    const main = id === RECOMMENDED;
    const fg = main ? colors.inkText : colors.ink;
    const dim = main ? colors.inkMuted : colors.ash;
    const price = priceLines(id, billing);
    const chosen = id !== 'free' && picked === id;
    return (
      <Rise key={id} delay={80 + i * 80} style={wide ? { flex: main ? 1.12 : 1, minWidth: 0 } : undefined}>
        <View testID={`plan-${id}`} style={{ backgroundColor: main ? colors.ink : colors.surface, borderWidth: 2, borderColor: id === 'free' ? colors.surface : colors.ink, borderRadius: 30, padding: main ? 26 : 22, paddingVertical: main ? 28 : 22, gap: 20 }}>
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 30, gap: 10 }}>
              <Text accessibilityRole="header" style={{ fontFamily: font.bold, fontSize: main ? 30 : 24, lineHeight: main ? 34 : 28, letterSpacing: -1, color: fg }}>{p.name}</Text>
              {current === id ? (
                <View style={{ borderRadius: 15, minHeight: 30, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: main ? '#262625' : colors.chip }}><Text style={{ fontSize: 13, fontFamily: font.semibold, color: fg }}>Your plan</Text></View>
              ) : BADGE[id] ? (
                <View style={{ borderRadius: 15, minHeight: 30, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: main ? colors.inkText : colors.ink }}><Text style={{ fontSize: 13, fontFamily: font.semibold, color: main ? colors.ink : colors.inkText }}>{BADGE[id]}</Text></View>
              ) : null}
            </View>
            <Text style={{ fontSize: main ? 17 : 15, lineHeight: main ? 23 : 21, fontFamily: font.medium, color: fg }}>{p.job}</Text>
          </View>

          <View style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 7 }}>
              <Text style={{ fontFamily: font.bold, fontSize: main ? 48 : 34, lineHeight: main ? 52 : 38, letterSpacing: main ? -2 : -1.2, color: fg }}>{price.amount}</Text>
              <Text style={{ fontSize: 15, fontFamily: font.medium, color: dim }}>{price.per}</Text>
            </View>
            <Text style={{ fontSize: 13, lineHeight: 18, color: dim }}>{price.note}</Text>
            {price.other ? <Text style={{ fontSize: 13, lineHeight: 18, fontFamily: font.semibold, color: fg }}>{price.other}</Text> : null}
          </View>

          <View style={{ gap: 14 }}>
            {p.after ? <Text style={{ fontSize: 13, fontFamily: font.semibold, color: dim }}>{p.after}</Text> : null}
            {p.lines.map((l) => (
              <View key={l.title} style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ marginTop: 2 }}><Icon name="check" size={16} strokeWidth={2.6} color={fg} /></View>
                <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                  <Text style={{ fontSize: 15, lineHeight: 20, fontFamily: font.semibold, letterSpacing: -0.2, color: fg }}>{l.title}</Text>
                  <Text style={{ fontSize: 14, lineHeight: 19, color: dim }}>{l.body}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={{ gap: 12 }}>
            <Text style={{ fontSize: 13, lineHeight: 18, color: dim }}>{p.bestFor}</Text>
            {current === id ? null : id === 'free' ? (
              onFree ? <Button label="Start free" variant="secondary" onPress={onFree} /> : null
            ) : chosen ? (
              <View style={{ gap: 4 }}>
                <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                  <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: fg, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={14} strokeWidth={3} color={main ? colors.ink : colors.inkText} /></View>
                  <Text style={{ flex: 1, fontSize: 14, lineHeight: 19, fontFamily: font.medium, color: fg }}>{p.name} is your pick. It isn’t open yet, so nothing was charged.</Text>
                </View>
                <Button label="Undo" variant="ghost" textColor={fg} onPress={() => onPick(null)} style={{ alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 0 }} />
              </View>
            ) : (
              <Button label={`Choose ${p.name}`} variant={main ? 'inverse' : 'secondary'} onPress={() => onPick(id)} />
            )}
          </View>
        </View>
      </Rise>
    );
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={{ width: '100%', maxWidth: 420, alignSelf: wide ? 'center' : 'stretch' }}>
        <Segments<Billing> options={[{ value: 'month', label: 'Monthly' }, { value: 'term', label: `Full term, save ${leastSaving()}%+` }]} value={billing} onChange={setBilling} />
      </View>
      <View style={wide ? { flexDirection: 'row', gap: 14, alignItems: 'center' } : { gap: 12 }}>{order.map(card)}</View>
    </View>
  );
}

/** What's in each plan, row by row, with what isn't built yet marked. */
export function CompareTable() {
  const { wide } = useLayout();
  const w = wide ? 130 : 62;
  const cols: Plan[] = ['free', 'plus', 'pro'];
  return (
    <View style={{ gap: 12 }}>
      <Text variant="title" accessibilityRole="header" style={{ paddingHorizontal: 4 }}>What’s in each plan</Text>
      <View style={{ backgroundColor: colors.surface, borderRadius: 26, overflow: 'hidden', paddingHorizontal: wide ? 22 : 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 50 }}>
          <View style={{ flex: 1 }} />
          {cols.map((c) => <Text key={c} style={{ width: w, textAlign: 'center', fontSize: 14, fontFamily: c === RECOMMENDED ? font.bold : font.medium, color: c === RECOMMENDED ? colors.ink : colors.ash }}>{PLANS[c].name}</Text>)}
        </View>
        {COMPARE.map((r) => (
          <View
            key={r.label}
            accessible
            accessibilityLabel={`${r.label}${r.soon ? ', coming soon' : ''}. ${cols.map((c) => `${PLANS[c].name}: ${r[c] === true ? 'yes' : r[c] === false ? 'no' : r[c]}`).join('. ')}`}
            style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#ECECEA' }}
          >
            <View style={{ flex: 1, minWidth: 0, paddingRight: 8, gap: 1 }}>
              <Text style={{ fontSize: 14, lineHeight: 18, fontFamily: font.medium }}>{r.label}</Text>
              {r.soon ? <Text variant="sub" style={{ fontSize: 12, lineHeight: 16 }}>Soon</Text> : null}
            </View>
            {cols.map((c) => (
              <View key={c} style={{ width: w, alignItems: 'center' }}>
                {r[c] === true ? <Icon name="check" size={16} strokeWidth={2.6} /> : r[c] === false ? <View style={{ width: 10, height: 2, borderRadius: 1, backgroundColor: colors.mist }} /> : <Text style={{ fontSize: 12, lineHeight: 15, textAlign: 'center', fontFamily: c === 'free' ? font.medium : font.semibold }}>{r[c]}</Text>}
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}
