import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { initialState, onboardingReducer, type Action, type OnboardingState } from './state';
import { loadDraft, saveDraft } from './storage';
import { tailor, type Tailored } from './tailor';

type Ctx = { state: OnboardingState; dispatch: (a: Action) => void; tailored: Tailored; ready: boolean };

const OnboardingContext = createContext<Ctx | null>(null);

type Internal = OnboardingState & { ready: boolean };
type InternalAction = Action | { type: 'hydrate'; state: OnboardingState | null };

function reducer(s: Internal, a: InternalAction): Internal {
  if (a.type === 'hydrate') return { ...(a.state ?? s), ready: true };
  return { ...onboardingReducer(s, a), ready: s.ready };
}

export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const [s, dispatch] = useReducer(reducer, { ...initialState, ready: false });
  const hydrated = useRef(false);

  useEffect(() => {
    loadDraft().then((d) => {
      hydrated.current = true;
      dispatch({ type: 'hydrate', state: d });
    });
  }, []);

  useEffect(() => {
    if (!hydrated.current || !s.ready) return;
    const { ready, ...state } = s;
    saveDraft(state).catch(() => {});
  }, [s]);

  const value = useMemo<Ctx>(() => {
    const { ready, ...state } = s;
    return { state, dispatch, tailored: tailor(state.answers), ready };
  }, [s]);

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

export function useOnboarding(): Ctx {
  const c = useContext(OnboardingContext);
  if (!c) throw new Error('useOnboarding must be used inside OnboardingProvider');
  return c;
}
