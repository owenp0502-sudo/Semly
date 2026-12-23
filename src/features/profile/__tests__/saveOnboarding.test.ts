import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadDraft, saveDraft } from '@/features/onboarding/storage';
import { initialState } from '@/features/onboarding/state';
import { tailor } from '@/features/onboarding/tailor';
import { saveOnboarding, toProfileUpdate } from '../saveOnboarding';

const mockEq = jest.fn();
const mockUpdate = jest.fn(() => ({ eq: mockEq }));
jest.mock('@/lib/supabase', () => ({ supabase: { from: () => ({ update: mockUpdate }) } }));

const draft = { ...initialState, done: true, index: 6, answers: { ...initialState.answers, name: 'Ana', goals: ['gpa'], workHours: '20plus' as const } };

beforeEach(async () => {
  await AsyncStorage.clear();
  mockEq.mockReset();
  mockUpdate.mockClear();
});

test('maps answers to profile columns', () => {
  const p = toProfileUpdate(draft.answers, tailor(draft.answers), 'America/Los_Angeles');
  expect(p.work_hours).toBe('20plus');
  expect(p.goals).toEqual(['gpa']);
  expect(p.reminder_lead).toBe('few_days');
  expect(p.timezone).toBe('America/Los_Angeles');
  expect(typeof p.onboarded_at).toBe('string');
});

test('a failed save keeps the draft', async () => {
  await saveDraft(draft);
  mockEq.mockResolvedValue({ error: { message: 'offline' } });
  await expect(saveOnboarding('user-1')).resolves.toBe('failed');
  expect(await loadDraft()).not.toBeNull();
});

test('a thrown network error keeps the draft', async () => {
  await saveDraft(draft);
  mockEq.mockRejectedValue(new Error('network'));
  await expect(saveOnboarding('user-1')).resolves.toBe('failed');
  expect(await loadDraft()).not.toBeNull();
});

test('a successful save clears the draft', async () => {
  await saveDraft(draft);
  mockEq.mockResolvedValue({ error: null });
  await expect(saveOnboarding('user-1')).resolves.toBe('saved');
  expect(mockEq).toHaveBeenCalledWith('id', 'user-1');
  expect(await loadDraft()).toBeNull();
});

test('nothing to save without a draft', async () => {
  await expect(saveOnboarding('user-1')).resolves.toBe('nothing_to_save');
  expect(mockUpdate).not.toHaveBeenCalled();
});

test('a plan picked in the survey is saved; no pick sends nothing', () => {
  const t = tailor(draft.answers);
  expect(toProfileUpdate({ ...draft.answers, plan: 'plus' }, t, 'UTC').plan_interest).toBe('plus');
  expect(toProfileUpdate(draft.answers, t, 'UTC')).not.toHaveProperty('plan_interest');
});
