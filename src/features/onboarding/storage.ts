import AsyncStorage from '@react-native-async-storage/async-storage';
import type { OnboardingState } from './state';

export const DRAFT_KEY = 'semly.onboarding.v1';

export async function saveDraft(s: OnboardingState): Promise<void> {
  await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(s));
}

export async function loadDraft(): Promise<OnboardingState | null> {
  try {
    const raw = await AsyncStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (typeof s?.index !== 'number' || !s.answers || !Array.isArray(s.answers.goals)) return null;
    return { done: false, ...s } as OnboardingState;
  } catch {
    return null;
  }
}

export async function clearDraft(): Promise<void> {
  await AsyncStorage.removeItem(DRAFT_KEY);
}
