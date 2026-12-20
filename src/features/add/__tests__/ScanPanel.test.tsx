import { act, render, screen } from '@testing-library/react-native';
import { CountUp, SCAN_STEPS, ScanPanel } from '../ScanPanel';

test('shows what it is reading and announces it politely', async () => {
  await render(<ScanPanel label="Reading syllabus.pdf…" />);
  expect(screen.getByText('Reading syllabus.pdf…')).toBeTruthy();
  expect(screen.getByLabelText('Scanning. Reading syllabus.pdf…')).toBeTruthy();
});

test('status lines move on while it works', async () => {
  jest.useFakeTimers();
  await render(<ScanPanel label="Reading your text…" />);
  expect(screen.getByText(SCAN_STEPS[0])).toBeTruthy();
  await act(async () => {
    jest.advanceTimersByTime(1700);
  });
  expect(screen.getByText(SCAN_STEPS[1])).toBeTruthy();
  jest.useRealTimers();
});

test('the deadline count lands on the real number', async () => {
  jest.useFakeTimers();
  await render(<CountUp to={23} />);
  await act(async () => {
    jest.advanceTimersByTime(2000);
  });
  expect(screen.getByText('23')).toBeTruthy();
  jest.useRealTimers();
});
