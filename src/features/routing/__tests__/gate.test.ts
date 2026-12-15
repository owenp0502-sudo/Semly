import { decideRoute } from '../gate';

const base = { hasDraft: false, draftDone: false, signedIn: false, onboarded: false, path: '/' };

test('first open goes to the survey', () => {
  expect(decideRoute(base)).toBe('/onboarding');
});

test('onboarded and signed in never sees the survey again', () => {
  expect(decideRoute({ ...base, signedIn: true, onboarded: true, path: '/onboarding' })).toBe('/');
  expect(decideRoute({ ...base, signedIn: true, onboarded: true, path: '/sign-in' })).toBe('/');
  expect(decideRoute({ ...base, signedIn: true, onboarded: true, path: '/vault' })).toBeNull();
});

test('signed in with an unsaved draft waits for the save instead of redirecting', () => {
  expect(decideRoute({ ...base, signedIn: true, hasDraft: true, draftDone: true, path: '/add' })).toBeNull();
});

test('a finished survey without an account goes to sign-in', () => {
  expect(decideRoute({ ...base, hasDraft: true, draftDone: true, path: '/semester' })).toBe('/sign-in');
});

test('survey, sign-in and upgrade pages are open to signed-out visitors', () => {
  for (const path of ['/onboarding', '/sign-in', '/upgrade']) expect(decideRoute({ ...base, path })).toBeNull();
});

test('signed in on a new device without a draft or profile answers goes to the survey', () => {
  expect(decideRoute({ ...base, signedIn: true, path: '/' })).toBe('/onboarding');
  expect(decideRoute({ ...base, signedIn: true, path: '/onboarding' })).toBeNull();
});
