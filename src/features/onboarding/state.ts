import type { PaidPlan, ReminderLead, WorkHours } from '@/lib/types';
import { STEPS } from './steps';

export type Answers = {
  name?: string;
  school?: string;
  year?: string;
  major?: string;
  goals: string[];
  struggles: string[];
  workHours?: WorkHours;
  reminderLead?: ReminderLead;
  wantsPush?: boolean;
  /** Picked on the plans step; saved with everything else at sign-in. */
  plan?: PaidPlan;
};

export type OnboardingState = { index: number; answers: Answers; done: boolean };

type MultiField = 'goals' | 'struggles';
type SingleField = Exclude<keyof Answers, MultiField>;

export type Action =
  | { type: 'answer'; field: MultiField; value: string }
  | { type: 'answer'; field: SingleField; value: Answers[SingleField] }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'skip' };

export const initialState: OnboardingState = { index: 0, answers: { goals: [], struggles: [] }, done: false };

const MULTI: MultiField[] = ['goals', 'struggles'];
const last = STEPS.length - 1;

export function onboardingReducer(state: OnboardingState, action: Action): OnboardingState {
  switch (action.type) {
    case 'answer': {
      if ((MULTI as string[]).includes(action.field)) {
        const field = action.field as MultiField;
        const value = action.value as string;
        const cur = state.answers[field];
        const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
        return { ...state, answers: { ...state.answers, [field]: next } };
      }
      return { ...state, answers: { ...state.answers, [action.field]: action.value } };
    }
    case 'next':
      return state.index >= last ? { ...state, done: true } : { ...state, index: state.index + 1 };
    case 'back':
      return { ...state, done: false, index: Math.max(0, state.index - 1) };
    case 'skip':
      if (state.index === 0) return state;
      return state.index >= last ? { ...state, done: true } : { ...state, index: state.index + 1 };
  }
}
