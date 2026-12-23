import { buildEvidence, searchWords, studentDay } from '../../../../supabase/functions/_shared/ask';
import { answerPrompt } from '../../../../supabase/functions/_shared/grounded';

const p = (id: string, content = 'text') => ({ passage_id: id, file_id: 'f', title: 'Syllabus', page: 1, content });

test('search gets the syllabus’s words as well as the student’s', () => {
  expect(searchWords('what if i’m absent')).toContain('attendance');
  expect(searchWords('can I turn it in late?')).toContain('penalty');
  expect(searchWords('who was Madison')).toBe('who was Madison');
});

test('a short follow-up leans on the question before it', () => {
  expect(searchWords('and the midterm?', ['How is the final graded?'])).toContain('How is the final graded?');
  expect(searchWords('What is the policy on bringing notes?', ['How is the final graded?'])).not.toContain('How is the final graded?');
});

test('evidence keeps the best passages first, never twice, and facts know their class', () => {
  const ev = buildEvidence([p('b'), p('a')], [p('a'), p('c')], [{ id: 'c1', code: 'PLS 2010', name: 'Intro' }],
    [{ class_id: 'c1', title: 'Final', type: 'exam', due_at: '2026-12-14T12:00:00Z', weight: 30, needs_confirmation: false, source_file_id: 'f' }, { class_id: 'other', title: 'Not mine', type: null, due_at: null, weight: null, needs_confirmation: false, source_file_id: null }],
    [{ class_id: 'c1', name: 'Papers', weight: 40 }]);
  expect(ev.map((e) => e.key)).toEqual(['E1', 'E2', 'E3', 'E4', 'E5']);
  expect(ev[3]).toMatchObject({ kind: 'deadline', classId: 'c1' });
  expect(ev[4].text).toBe('Papers counts for 40% of the final grade in PLS 2010.');
});

test('only a believable date from the phone is used', () => {
  const now = new Date('2026-12-24T03:00:00Z');
  expect(studentDay('2026-12-23', now)).toBe('2026-12-23');
  expect(studentDay('2020-01-01', now)).toBe('2026-12-24');
  expect(studentDay('soon', now)).toBe('2026-12-24');
});

test('the prompt carries today and earlier questions only as context', () => {
  const t = answerPrompt('What about the midterm?', [], { today: '2026-12-23', earlier: ['When is the final?'] });
  expect(t).toContain('Today is Wednesday, December 23, 2026');
  expect(t).toContain('When is the final?');
});
