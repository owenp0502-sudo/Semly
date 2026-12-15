import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearDraft, DRAFT_KEY, loadDraft, saveDraft } from '../storage';
import { initialState } from '../state';

beforeEach(() => AsyncStorage.clear());

test('a saved draft loads back the same', async () => {
  const s = { ...initialState, index: 3, answers: { ...initialState.answers, name: 'Ana', goals: ['gpa'] } };
  await saveDraft(s);
  expect(await loadDraft()).toEqual(s);
});

test('cleared draft loads as null', async () => {
  await saveDraft(initialState);
  await clearDraft();
  expect(await loadDraft()).toBeNull();
});

test('corrupted draft loads as null without throwing', async () => {
  await AsyncStorage.setItem(DRAFT_KEY, '{not json');
  await expect(loadDraft()).resolves.toBeNull();
});
