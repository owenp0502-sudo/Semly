import type { VaultFile } from '@/features/vault/model';
import { headsUp, homeHeadline, recommend, whenWord } from '../plan';
import type { ClassRow, ItemRow } from '@/features/semester/useSemester';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({ useFocusEffect: jest.fn(), router: {} }));

const today = '2027-03-08'; // a Monday
const item = (title: string, type: string, due: string | null, weight: number | null = null, o: Partial<ItemRow> = {}): ItemRow => ({ id: title, class_id: 'c1', title, type, due_at: due ? `${due}T12:00:00Z` : null, week: null, weight, needs_confirmation: false, status: 'open', ...o });
const classes = [{ id: 'c1', code: 'PLS 2010', name: 'Intro' }] as ClassRow[];
const file = (id: string, doc_type: string) => ({ id, title: id, class_id: 'c1', status: 'ready', doc_type }) as VaultFile;
const rec = (items: ItemRow[], files: VaultFile[] = [], guides: { file_id: string; title: string }[] = []) => recommend({ items, classes, files, guides, today });

test('days are named the way people say them', () => {
  expect(whenWord('2027-03-08', today)).toBe('today');
  expect(whenWord('2027-03-09', today)).toBe('tomorrow');
  expect(whenWord('2027-03-12', today)).toBe('Friday');
  expect(whenWord('2027-03-15', today)).toBe('Mon, Mar 15'); // "Monday" would sound like today
});

test('the headline says the most important thing', () => {
  expect(homeHeadline([item('Quiz 3', 'quiz', '2027-03-12')], today)).toBe('Quiz 3 Friday.');
  expect(homeHeadline([item('Quiz 3', 'quiz', '2027-03-12'), item('Response', 'assignment', today)], today)).toBe('Response is due today.');
  expect(homeHeadline([item('A', 'assignment', today), item('B', 'assignment', today)], today)).toBe('Two things due today.');
  expect(homeHeadline([item('A very long title for a research paper indeed', 'paper', '2027-03-10')], today)).toBe('Paper is due Wednesday.');
  expect(homeHeadline([item('Reading', 'reading', '2027-03-10', 1), item('Done', 'exam', '2027-03-09', 20, { status: 'done' })], today)).toBe('Nothing due today.');
});

test('coming up holds only what matters, in four weeks, not today', () => {
  const list = headsUp([item('Reading', 'reading', '2027-03-10', 1), item('Midterm', 'exam', '2027-03-17', 25), item('Homework', 'assignment', '2027-03-11', 10), item('Final', 'exam', '2027-05-10', 30), item('Now', 'exam', today)], today);
  expect(list.map((i) => i.title)).toEqual(['Homework', 'Midterm']);
});

describe('what to do next', () => {
  const midterm = item('Midterm', 'exam', '2027-03-12', 25);
  test('an exam with nothing to study from asks for notes; with notes, for a guide; with a guide, for review', () => {
    expect(rec([midterm])[0]).toMatchObject({ title: 'Upload your PLS 2010 notes and slides', to: '/add' });
    expect(rec([midterm], [file('Lecture 7', 'lecture')])[0]).toMatchObject({ title: 'Turn “Lecture 7” into a study guide', to: '/file/Lecture 7' });
    expect(rec([midterm], [file('Lecture 7', 'lecture')], [{ file_id: 'Lecture 7', title: 'Federalism' }])[0].title).toBe('Quiz yourself on PLS 2010');
  });
  test('tomorrow comes first, papers get an early start, never more than three', () => {
    const r = rec([midterm, item('Response 4', 'assignment', '2027-03-09', 2), item('Research paper', 'paper', '2027-03-24', 20), item('No date', 'other', null, null, { needs_confirmation: true })]);
    expect(r.map((x) => x.title)).toEqual(['Finish Response 4', 'Upload your PLS 2010 notes and slides', 'Start Research paper']);
    expect(r[2].why).toBe('It’s due Wed, Mar 24, and it’s 20% of your grade.');
  });
  test('a pile-up is seen coming', () => {
    const r = rec([item('Quiz', 'reading', '2027-03-15'), item('Problem set', 'assignment', '2027-03-15'), item('Response', 'assignment', '2027-03-16')]);
    expect(r[0].title).toBe('Get ahead on Quiz');
    expect(r[0].why).toContain('Three things');
  });
  test('done work is never suggested, and an empty term suggests nothing', () => {
    expect(rec([{ ...midterm, status: 'done' }])).toEqual([]);
    expect(rec([])).toEqual([]);
  });
  test('a class with only a syllabus asks for more, once', () => {
    expect(rec([], [file('Syllabus', 'syllabus')])).toEqual([expect.objectContaining({ title: 'Give Sem your PLS 2010 slides or notes', to: '/add' })]);
    expect(rec([], [file('Syllabus', 'syllabus'), file('Notes', 'notes')])).toEqual([]);
    expect(rec([midterm], [file('Syllabus', 'syllabus')]).filter((r) => r.to === '/add')).toHaveLength(1);
  });
});
