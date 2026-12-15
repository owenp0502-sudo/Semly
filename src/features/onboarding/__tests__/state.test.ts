import { initialState, onboardingReducer } from '../state';
import { STEPS } from '../steps';

test('the name step cannot be skipped', () => {
  const s = onboardingReducer(initialState, { type: 'skip' });
  expect(s.index).toBe(0);
});

test('skip from step 2 moves on', () => {
  const s = onboardingReducer({ ...initialState, index: 1 }, { type: 'skip' });
  expect(s.index).toBe(2);
});

test('back at the first step stays put', () => {
  expect(onboardingReducer(initialState, { type: 'back' }).index).toBe(0);
});

test('next on the last step finishes', () => {
  const last = { ...initialState, index: STEPS.length - 1 };
  const s = onboardingReducer(last, { type: 'next' });
  expect(s.done).toBe(true);
  expect(s.index).toBe(STEPS.length - 1);
});

test('multi-select answers toggle in and out', () => {
  let s = onboardingReducer(initialState, { type: 'answer', field: 'goals', value: 'exams' });
  expect(s.answers.goals).toEqual(['exams']);
  s = onboardingReducer(s, { type: 'answer', field: 'goals', value: 'gpa' });
  expect(s.answers.goals).toEqual(['exams', 'gpa']);
  s = onboardingReducer(s, { type: 'answer', field: 'goals', value: 'exams' });
  expect(s.answers.goals).toEqual(['gpa']);
});

test('single answers are set, and back keeps them', () => {
  let s = onboardingReducer({ ...initialState, index: 1 }, { type: 'answer', field: 'school', value: 'Cal Poly Pomona' });
  s = onboardingReducer(s, { type: 'next' });
  s = onboardingReducer(s, { type: 'back' });
  expect(s.index).toBe(1);
  expect(s.answers.school).toBe('Cal Poly Pomona');
});

test('steps follow the spec order', () => {
  expect(STEPS.map((s) => s.id)).toEqual(['name', 'school', 'yearMajor', 'goals', 'struggles', 'work', 'reminders']);
});
