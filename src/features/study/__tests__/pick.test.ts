import type { VaultFile } from '@/features/vault/model';
import type { ItemRow } from '@/features/semester/useSemester';
import { nextExam, readyToOrganize } from '../pick';

jest.mock('@/features/semester/useSemester', () => ({ dueOn: (i: { due_at: string | null }) => i.due_at?.slice(0, 10) ?? null }));

const item = (o: Partial<ItemRow>) => ({ id: 'i', class_id: 'c1', title: 'Midterm', type: 'exam', due_at: '2027-03-01T12:00:00Z', week: null, weight: 25, needs_confirmation: false, status: 'open', ...o }) as ItemRow;
const file = (o: Partial<VaultFile>) => ({ id: 'f', title: 'Notes', class_id: 'c1', doc_type: 'notes', status: 'ready', topics: [], ...o }) as VaultFile;

test('next exam skips past, finished, undated and non-exam work', () => {
  const items = [
    item({ id: 'past', due_at: '2027-02-01T12:00:00Z' }), item({ id: 'done', status: 'done', due_at: '2027-02-11T12:00:00Z' }), item({ id: 'nodate', due_at: null }),
    item({ id: 'paper', type: 'paper', due_at: '2027-02-12T12:00:00Z' }), item({ id: 'final', due_at: '2027-05-12T12:00:00Z' }), item({ id: 'mid' }),
  ];
  expect(nextExam(items, '2027-02-10')?.id).toBe('mid');
  expect(nextExam([], '2027-02-10')).toBeNull();
});

test('ready list leaves out made, failed and non-note files, and leads with the exam’s class', () => {
  const files = [file({ id: 'other', class_id: 'c2' }), file({ id: 'made' }), file({ id: 'bad', status: 'failed' }), file({ id: 'syl', doc_type: 'syllabus' }), file({ id: 'mine' })];
  expect(readyToOrganize(files, new Set(['made']), 'c1').map((f) => f.id)).toEqual(['mine', 'other']);
});
