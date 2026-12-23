import { fireEvent, render, screen } from '@testing-library/react-native';
import { CompareTable, PlanCards } from '../PlanCards';
import { COMPARE, leastSaving, PLANS, priceLines, PRICES, TERM_MONTHS, termSaving } from '../plans';

test('the saving shown is true for both paid plans', () => {
  for (const p of ['plus', 'pro'] as const) {
    const full = PRICES[p].month * TERM_MONTHS;
    expect(PRICES[p].term).toBeLessThanOrEqual(full * (1 - termSaving(p) / 100));
    expect(termSaving(p)).toBeGreaterThanOrEqual(leastSaving());
  }
  expect(priceLines('plus', 'term')).toMatchObject({ amount: '$12.99', per: 'a term' });
});

test('Plus is recommended, never called popular, and switching to monthly changes the price', async () => {
  await render(<PlanCards onPick={() => {}} />);
  expect(screen.getAllByText('Recommended')).toHaveLength(1);
  expect(screen.getAllByText('Recommended for exams')).toHaveLength(1);
  expect(screen.queryByText(/popular/i)).toBeNull();
  await fireEvent.press(screen.getByRole('radio', { name: 'Monthly' }));
  expect(screen.getByText('$4.99')).toBeTruthy();
  expect(screen.getByText('$11.99')).toBeTruthy();
});

test('picking and undoing a plan', async () => {
  const onPick = jest.fn();
  const r = await render(<PlanCards current="free" onPick={onPick} />);
  expect(screen.getByText('Your plan')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Choose Pro' }));
  expect(onPick).toHaveBeenCalledWith('pro');
  await r.rerender(<PlanCards current="free" picked="pro" onPick={onPick} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
  expect(onPick).toHaveBeenLastCalledWith(null);
});

test('everything that isn’t built says so, and each plan includes the one below it', async () => {
  await render(<CompareTable />);
  expect(screen.getAllByText('Soon')).toHaveLength(COMPARE.filter((r) => r.soon).length);
  for (const r of COMPARE) {
    if (r.free) expect(r.plus).toBeTruthy();
    if (r.plus) expect(r.pro).toBeTruthy();
  }
  expect(PLANS.pro.after).toContain('Plus');
});
