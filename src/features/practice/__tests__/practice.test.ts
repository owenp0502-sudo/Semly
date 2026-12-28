import { spread } from '../../../../supabase/functions/_shared/practice';
import { shuffled, weakTopics, type AnswerRow } from '../practice';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const p = (file: string, page: number) => ({ passage_id: `${file}${page}`, file_id: file, title: file, page, content: `${file} page ${page} `.repeat(6) });

test('every file gets a turn, and nothing repeats', () => {
  const all = [...Array.from({ length: 30 }, (_, i) => p('deck', i + 1)), p('notes', 1), p('quiz', 1)];
  const got = spread(all, 6, () => 0.5);
  expect(got).toHaveLength(6);
  expect(new Set(got.map((x) => x.passage_id)).size).toBe(6);
  expect(new Set(got.map((x) => x.file_id))).toEqual(new Set(['deck', 'notes', 'quiz']));
  expect(spread([{ ...p('a', 1), content: 'Title' }], 6)).toEqual([]); // a title page is nothing to ask about
});

test('a topic is weak only while its latest answer was wrong', () => {
  const r = (topic: string, correct: boolean): AnswerRow => ({ topic, correct, tutor_sessions: { class_id: 'c1' } });
  // Newest first
  expect(weakTopics([r('Federalism', true), r('Federalism', false), r('Courts', false), r('Rights', false), r('rights', false)])).toEqual([
    { classId: 'c1', topic: 'Rights', missed: 2 },
    { classId: 'c1', topic: 'Courts', missed: 1 },
  ]);
});

test('options are mixed up without losing any', () => {
  const o = ['right', 'b', 'c', 'd'];
  expect([...shuffled(o)].sort()).toEqual([...o].sort());
  expect(new Set(Array.from({ length: 80 }, () => shuffled(o).indexOf('right'))).size).toBe(4);
  expect(o[0]).toBe('right');
});
