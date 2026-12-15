import { fireEvent, render, screen } from '@testing-library/react-native';
import type { RulerWeek } from '@/features/semester/weeks';
import { Ruler } from '../Ruler';

const weeks: RulerWeek[] = Array.from({ length: 16 }, (_, i) => ({
  n: i + 1, start: '2027-01-18', marks: i === 8 ? ['tall', 'tall', 'small'] : ['small'], isCurrent: i === 5, isPast: i < 5,
}));

test('one button per week, labelled with its deadline count', async () => {
  await render(<Ruler weeks={weeks} selected={null} onSelect={() => {}} />);
  expect(screen.getAllByRole('button')).toHaveLength(16);
  expect(screen.getByRole('button', { name: 'Week 9, 3 deadlines' })).toBeTruthy();
});

test('pressing a week selects it', async () => {
  const onSelect = jest.fn();
  await render(<Ruler weeks={weeks} selected={9} onSelect={onSelect} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Week 2, 1 deadline' }));
  expect(onSelect).toHaveBeenCalledWith(2);
  expect(screen.getByRole('button', { name: 'Week 9, 3 deadlines' })).toBeSelected();
});
