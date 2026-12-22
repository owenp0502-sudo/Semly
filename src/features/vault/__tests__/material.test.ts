import { folderFor, matchClass, matchDateChanges, normalizeMaterial, kindIn, placeFile } from '../../../../supabase/functions/_shared/material';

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

describe('where a scanned file goes', () => {
  const guess = { classId: 'c1', suggestedClassId: null };
  test('Semly sorts it when the student left it alone', () => {
    expect(placeFile({ class_id: null, folder: 'unsorted', sorted_by: 'semly' }, 'exam', guess)).toEqual({ classId: 'c1', suggestedClassId: null, folder: 'assignments', docType: 'exam' });
  });
  test('the student’s class and folder win over the guess', () => {
    expect(placeFile({ class_id: 'c2', folder: 'lectures', sorted_by: 'student' }, 'notes', guess)).toEqual({ classId: 'c2', suggestedClassId: null, folder: 'lectures', docType: 'lecture' });
    expect(placeFile({ class_id: 'c2', folder: 'Lab', sorted_by: 'student' }, 'notes', guess)).toEqual({ classId: 'c2', suggestedClassId: null, folder: 'Lab', docType: 'notes' });
  });
  test('with only a class chosen, Semly still picks the folder', () => {
    expect(placeFile({ class_id: 'c2', folder: 'unsorted', sorted_by: 'student' }, 'lecture', guess).folder).toBe('lectures');
  });
  test('a file the student left Unsorted stays there, with a suggestion', () => {
    expect(placeFile({ class_id: null, folder: 'unsorted', sorted_by: 'student' }, 'notes', guess)).toEqual({ classId: null, suggestedClassId: 'c1', folder: 'unsorted', docType: 'notes' });
  });
  test('folders only correct the kind when they disagree with it', () => {
    expect(kindIn('notes', 'study_guide')).toBe('study_guide');
    expect(kindIn('assignments', 'lecture')).toBe('assignment');
    expect(kindIn('notes', 'syllabus')).toBe('syllabus');
    expect(kindIn('Lab', 'lecture')).toBe('lecture');
  });
});
