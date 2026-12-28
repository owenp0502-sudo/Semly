import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AI_NAME } from '@/features/ask/ai';
import { AskBar } from '@/features/ask/AskBar';
import { fmtDay } from '@/features/semester/format';
import { ItemRow } from '@/features/semester/ItemRow';
import { relativeDue } from '@/features/semester/relative';
import { useItemEditor } from '@/features/semester/useItemEditor';
import { Coverage } from '@/features/vault/Coverage';
import { useVaultEditor } from '@/features/vault/useVaultEditor';
import { useMarkDone } from '@/features/semester/useMarkDone';
import { dueOn, type ClassRow, type ItemRow as Item } from '@/features/semester/useSemester';
import { todayIso } from '@/features/semester/weeks';
import { supabase } from '@/lib/supabase';
import { colors, font } from '@/theme/tokens';
import { BackLink } from '@/ui/BackLink';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Rise } from '@/ui/motion';
import { Columns } from '@/ui/Columns';
import { useLayout } from '@/ui/useLayout';
import { PageSkeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';

type Category = { id: string; name: string; weight: number };
type Policy = { id: string; kind: string; text: string };

const SHADES = ['#000000', '#3F3F3E', '#6E6E6B', '#9A9A97', '#C2C2BF', '#DADAD7'];
const POLICY_LABEL: Record<string, string> = { late: 'Late work', drops: 'Dropped scores', attendance: 'Absences', ai: 'AI tools', grading: 'Grading', other: 'Also' };

export default function ClassPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { wide, columns } = useLayout();
  const [cls, setCls] = useState<ClassRow | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [files, setFiles] = useState<{ doc_type: string | null; status: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    await Promise.all([
      supabase.from('classes').select('id, code, name, grade_target, meeting_info, professor, term_id').eq('id', id).maybeSingle(),
      supabase.from('grade_categories').select('id, name, weight').eq('class_id', id).order('weight', { ascending: false }),
      supabase.from('policies').select('id, kind, text').eq('class_id', id),
      supabase.from('items').select('id, class_id, title, type, due_at, week, weight, needs_confirmation, status').eq('class_id', id).order('due_at', { nullsFirst: false }),
      supabase.from('files').select('doc_type, status').eq('class_id', id),
    ]).then(([c, g, p, i, f]) => {
      setFiles((f.data as typeof files) ?? []);
      setCls(c.data as ClassRow | null);
      setCats((g.data as Category[]) ?? []);
      setPolicies((p.data as Policy[]) ?? []);
      setItems((i.data as Item[]) ?? []);
      setLoading(false);
    });
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const setDone = useCallback(async (itemId: string, done: boolean) => {
    const put = (status: Item['status']) => setItems((all) => all.map((x) => (x.id === itemId ? { ...x, status } : x)));
    put(done ? 'done' : 'open');
    const { error } = await supabase.from('items').update({ status: done ? 'done' : 'open' }).eq('id', itemId);
    if (error) put(done ? 'open' : 'done');
    return !error;
  }, []);
  const markDone = useMarkDone(setDone);

  const editor = useItemEditor({ items, classes: cls ? [cls] : [], classById: () => cls ?? undefined, refresh: load });
  const vault = useVaultEditor({ classes: cls ? [cls] : [], files: [], onChanged: load, onClassDeleted: () => router.replace('/semester') });

  const prof = cls?.professor;
  const today = todayIso();
  const next = items.find((i) => i.status === 'open' && dueOn(i) && dueOn(i)! >= today);
  const doneCount = items.filter((i) => i.status === 'done').length;

  // The same parts on every screen; a phone shows them in one line, a computer side by side
  const ask = cls ? (<>
          <AskBar classId={cls.id} label={`Ask ${AI_NAME} about ${cls.code ?? cls.name}`} />

    </>) : null;
  const deadlines = cls ? (<>
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 }}>
              <View style={{ gap: 2 }}>
                <Text variant="title">Every deadline</Text>
                {items.length ? <Text variant="sub">Tap one to change it</Text> : null}
              </View>
              <Button label="Add" variant="secondary" onPress={() => editor.add()} style={{ minHeight: 40, paddingHorizontal: 18 }} />
            </View>
            <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
              {items.length ? items.map((i, k) => <ItemRow key={i.id} item={i} cls={cls} first={k === 0} link={false} onDone={markDone} onOpen={editor.edit} />) : <Text variant="sub" style={{ padding: 18 }}>No dated work found in the syllabus.</Text>}
            </Card>
          </View>

    </>) : null;
  const about = cls ? (<>
          {files.some((f) => f.status === 'ready' && f.doc_type !== 'syllabus') ? <Button label="Quiz me on this class" onPress={() => router.push(`/practice?class=${cls.id}`)} /> : null}

          <Coverage files={files} name={cls.code ?? cls.name} />

          {cats.length ? (
            <Card style={{ gap: 12 }}>
              <Text variant="title">How you’re graded</Text>
              <View style={{ flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', gap: 2 }}>
                {cats.map((c, k) => <View key={c.id} style={{ flex: Math.max(c.weight, 0.5), backgroundColor: SHADES[Math.min(k, SHADES.length - 1)] }} />)}
              </View>
              {cats.map((c, k) => (
                <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 3 }}>
                  <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: SHADES[Math.min(k, SHADES.length - 1)], borderWidth: 1, borderColor: 'rgba(0,0,0,0.12)' }} />
                  <Text style={{ flex: 1, fontSize: 14 }}>{c.name}</Text>
                  <Text numeric style={{ fontSize: 14, fontFamily: font.semibold }}>{c.weight}%</Text>
                </View>
              ))}
            </Card>
          ) : null}

          {policies.length ? (
            <View style={{ gap: 10 }}>
              <Text variant="title" style={{ paddingHorizontal: 4 }}>Rules from the syllabus</Text>
              <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
                {policies.map((p, k) => (
                  <View key={p.id} style={{ flexDirection: 'row', gap: 14, paddingVertical: 13, paddingHorizontal: 18, borderTopWidth: k ? 1 : 0, borderTopColor: '#ECECEA' }}>
                    <Text variant="sub" style={{ width: 100 }}>{POLICY_LABEL[p.kind] ?? 'Also'}</Text>
                    <Text style={{ flex: 1, fontSize: 14, lineHeight: 20, fontFamily: font.medium }}>{p.text}</Text>
                  </View>
                ))}
              </Card>
            </View>
          ) : null}

          {prof?.name ? (
            <Card style={{ gap: 6 }}>
              <Text variant="title">{prof.name}</Text>
              {prof.officeHours ? <Text variant="sub">Office hours: {prof.officeHours}</Text> : null}
              {prof.office ? <Text variant="sub">{prof.office}</Text> : null}
              {prof.email ? <Button label="Email professor" variant="secondary" onPress={() => Linking.openURL(`mailto:${prof.email}`)} style={{ alignSelf: 'flex-start', minHeight: 44, marginTop: 6 }} /> : null}
            </Card>
          ) : null}

    </>) : null;
  const change = cls ? (<>
          <Button label="Edit or delete this class" variant="ghost" onPress={() => vault.editClass(cls)} />
    </>) : null;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={{ paddingTop: 16 + insets.top, paddingBottom: 40 + insets.bottom, paddingHorizontal: wide ? 36 : 16, gap: 20, width: '100%', maxWidth: columns ? 1360 : 760, alignSelf: 'center' }}>
      <BackLink fallback="/semester" />

      {loading ? <PageSkeleton /> : !cls ? (
        <Card><Text variant="title">This class isn’t here anymore</Text></Card>
      ) : (
        <>
          <Rise>
            <View style={{ backgroundColor: colors.ink, borderRadius: 30, padding: 22, gap: 22 }}>
              <View style={{ gap: 8 }}>
                <Text accessibilityRole="header" style={{ color: colors.inkText, fontFamily: font.bold, fontSize: 32, lineHeight: 35, letterSpacing: -1.2 }}>{cls.name}</Text>
                <Text style={{ color: colors.inkMuted, fontSize: 15, lineHeight: 21 }}>{[cls.code, cls.meeting_info].filter(Boolean).join(', ')}</Text>
              </View>
              {next ? (
                <View style={{ gap: 3 }}>
                  <Text style={{ color: colors.inkMuted, fontSize: 13 }}>Next up</Text>
                  <Text style={{ color: colors.inkText, fontFamily: font.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.3 }}>{next.title}</Text>
                  <Text style={{ color: colors.inkMuted, fontSize: 14 }}>{relativeDue(dueOn(next)!, today)}, {fmtDay(dueOn(next)!)}</Text>
                </View>
              ) : null}
              {items.length ? (
                <View style={{ gap: 8 }}>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: '#3A3A39', overflow: 'hidden' }}>
                    <View style={{ height: 6, borderRadius: 3, width: `${(doneCount / items.length) * 100}%`, backgroundColor: colors.inkText }} />
                  </View>
                  <Text numeric style={{ color: colors.inkMuted, fontSize: 13 }}>{doneCount} of {items.length} done</Text>
                </View>
              ) : null}
            </View>
          </Rise>

          {columns ? <Columns left={<>{ask}{deadlines}</>} right={<>{about}{change}</>} /> : <>{ask}{about}{deadlines}{change}</>}
          {editor.sheet}
          {vault.sheet}
        </>
      )}
    </ScrollView>
  );
}
