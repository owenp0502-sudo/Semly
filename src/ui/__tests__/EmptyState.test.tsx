import { fireEvent, render, screen } from '@testing-library/react-native';
import { EmptyState } from '../EmptyState';

test('shows its copy and runs the action', async () => {
  const onAction = jest.fn();
  await render(<EmptyState title="Nothing here yet" body="Add a syllabus to start." actionLabel="Add a syllabus" onAction={onAction} />);
  expect(screen.getByText('Nothing here yet')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Add a syllabus' }));
  expect(onAction).toHaveBeenCalled();
});
