import { folderFor, matchClass, matchDateChanges, normalizeMaterial } from '../../../../supabase/functions/_shared/material';

const classes = [
  { id: 'a', code: 'PLS 2010', name: 'Intro to Political Science' },
  { id: 'b', code: 'PLS 2100', name: 'Political Theory' },
  { id: 'c', code: 'STA 1200', name: 'Statistics' },
];

describe('normalizeMaterial', () => {
  test('cleans fields and caps sizes', () => {
    const m = normalizeMaterial({
      docType: 'lecture', title: '  Lecture 7: Federalism ', date: '2027-02-23',
      topics: [' Federalism', 'MADISON', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
      text: 'x'.repeat(70000), classHint: { code: 'PLS 2010', name: null },
      dateChanges: [{ itemTitle: 'Midterm', newDate: '2027-04-02' }, { itemTitle: 'Bad', newDate: 'April' }],
    });
    expect(m.docType).toBe('lecture');
    expect(m.title).toBe('Lecture 7: Federalism');
    expect(m.topics).toHaveLength(8);
    expect(m.topics[0]).toBe('federalism');
    expect(m.text).toHaveLength(60000);
    expect(m.dateChanges).toEqual([{ itemTitle: 'Midterm', newDate: '2027-04-02' }]);
  });
  test('garbage never throws', () => {
    for (const g of [null, 'x', 3, { docType: 'banana' }]) {
      const m = normalizeMaterial(g);
      expect(m.docType).toBe('other');
      expect(m.title).toBe('Untitled');
      expect(m.classHint).toBeNull();
    }
  });
});

describe('matchClass', () => {
  test('exact code ignoring case and spaces files it', () => {
    expect(matchClass({ code: 'pls2010', name: null }, classes)).toEqual({ classId: 'a', suggestedClassId: null });
  });
  test('exact name files it', () => {
    expect(matchClass({ code: null, name: 'statistics' }, classes)).toEqual({ classId: 'c', suggestedClassId: null });
  });
  test('a near miss that fits two classes files nothing', () => {
    expect(matchClass({ code: 'PLS 210', name: null }, classes)).toEqual({ classId: null, suggestedClassId: null });
  });
  test('a near miss that fits one class is only suggested', () => {
    expect(matchClass({ code: null, name: 'Political Science' }, classes)).toEqual({ classId: null, suggestedClassId: 'a' });
  });
  test('no classes or no hint', () => {
    expect(matchClass({ code: 'PLS 2010', name: null }, [])).toEqual({ classId: null, suggestedClassId: null });
    expect(matchClass(null, classes)).toEqual({ classId: null, suggestedClassId: null });
  });
});

test('folderFor', () => {
  expect(folderFor('lecture', true)).toBe('lectures');
  expect(folderFor('study_guide', true)).toBe('notes');
  expect(folderFor('announcement', true)).toBe('notes');
  expect(folderFor('exam', true)).toBe('assignments');
  expect(folderFor('assignment', true)).toBe('assignments');
  expect(folderFor('lecture', false)).toBe('unsorted');
});

describe('matchDateChanges', () => {
  const items = [
    { id: '1', title: 'Midterm', due_at: '2027-03-29T12:00:00Z' },
    { id: '2', title: 'Paper 1', due_at: '2027-03-19T12:00:00Z' },
    { id: '3', title: 'Paper 2', due_at: null },
  ];
  test('one clear match becomes a change', () => {
    expect(matchDateChanges([{ itemTitle: 'midterm', newDate: '2027-04-02' }], items)).toEqual([{ itemId: '1', oldValue: '2027-03-29', newValue: '2027-04-02' }]);
  });
  test('ambiguous or unknown titles create nothing', () => {
    expect(matchDateChanges([{ itemTitle: 'Paper', newDate: '2027-04-02' }], items)).toEqual([]);
    expect(matchDateChanges([{ itemTitle: 'Final', newDate: '2027-04-02' }], items)).toEqual([]);
  });
  test('same date is not a change', () => {
    expect(matchDateChanges([{ itemTitle: 'Midterm', newDate: '2027-03-29' }], items)).toEqual([]);
  });
});
