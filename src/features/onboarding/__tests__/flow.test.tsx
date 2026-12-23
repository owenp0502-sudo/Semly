import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { OnboardingFlow } from '../OnboardingFlow';
import { OnboardingProvider } from '../OnboardingProvider';
import { DRAFT_KEY } from '../storage';
import { tailor } from '../tailor';

const ui = (props: Partial<React.ComponentProps<typeof OnboardingFlow>> = {}) => (
  <OnboardingProvider>
    <OnboardingFlow onStartFree={jest.fn()} {...props} />
  </OnboardingProvider>
);

beforeEach(() => AsyncStorage.clear());

test('the name step has no Skip, the school step does', async () => {
  await render(ui());
  await screen.findByText('What should we call you?');
  expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Your first name'), 'Ana');
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByText('Where do you go to school?');
  expect(screen.getByRole('button', { name: 'Skip' })).toBeTruthy();
});

test('Back from step 3 shows the step 2 answer again', async () => {
  await render(ui());
  await screen.findByText('What should we call you?');
  await fireEvent.changeText(screen.getByLabelText('Your first name'), 'Ana');
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  await fireEvent.changeText(await screen.findByLabelText('Your school'), 'Cal Poly Pomona');
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByText('What year are you, and what’s your major?');
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(await screen.findByDisplayValue('Cal Poly Pomona')).toBeTruthy();
});

test('finishing shows the tailored summary, then the offer with both choices', async () => {
  const answers = { name: 'Ana', goals: ['exams'], struggles: [], workHours: '20plus', reminderLead: 'week' };
  await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify({ index: 6, answers, done: false }));
  const onStartFree = jest.fn();
  await render(ui({ onStartFree }));
  await screen.findByText('When should we remind you?');
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  for (const line of tailor(answers as never).summary) expect(await screen.findByText(line)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  expect(await screen.findByRole('button', { name: 'Choose Plus' })).toBeTruthy();
  await fireEvent.press(screen.getAllByRole('button', { name: 'Start free' })[0]);
  expect(onStartFree).toHaveBeenCalled();
});

test('resumes on the saved step after a reload', async () => {
  await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify({ index: 3, answers: { name: 'Ana', goals: [], struggles: [] }, done: false }));
  await render(ui());
  expect(await screen.findByText('What do you want this semester?')).toBeTruthy();
});

test('the semester card builds as you answer and doubles as progress', async () => {
  await render(ui());
  await screen.findByText('What should we call you?');
  expect(screen.getByText('Your semester')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Your first name'), 'Ana');
  expect(screen.getByText('Ana’s semester')).toBeTruthy();
  expect(screen.getByRole('progressbar')).toHaveProp('accessibilityValue', { min: 0, max: 7, now: 1 });
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByText('Where do you go to school?');
  expect(screen.getByRole('progressbar')).toHaveProp('accessibilityValue', { min: 0, max: 7, now: 2 });
});

test('goals show up on the card as you pick them', async () => {
  await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify({ index: 3, answers: { name: 'Ana', goals: [], struggles: [] }, done: false }));
  await render(ui());
  await screen.findByText('What do you want this semester?');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Do better on exams' }));
  expect(screen.getByRole('checkbox', { name: 'Do better on exams' })).toBeChecked();
  expect(screen.getByText('Better exams')).toBeTruthy();
});

test('the last step shows three plans and keeps the one you pick', async () => {
  await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify({ index: 6, answers: { name: 'Ana', goals: [], struggles: [] }, done: false }));
  await render(ui());
  await screen.findByText('When should we remind you?');
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
  for (const name of ['Free', 'Plus', 'Pro']) expect(await screen.findByRole('header', { name })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Choose Plus' }));
  expect(screen.getByText(/Plus is your pick. It isn’t open yet, so nothing was charged./)).toBeTruthy();
  expect(JSON.parse((await AsyncStorage.getItem(DRAFT_KEY))!).answers.plan).toBe('plus');
});
