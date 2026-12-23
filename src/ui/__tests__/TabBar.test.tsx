import { fireEvent, render, screen } from '@testing-library/react-native';
import { TabBar } from '../TabBar';

test('renders the five tabs with accessible names', async () => {
  await render(<TabBar active="index" onPress={() => {}} />);
  for (const name of ['Today', 'Semester', 'Vault', 'Study', 'Settings']) {
    expect(screen.getByRole('tab', { name })).toBeTruthy();
  }
});

test('only the active tab is selected, and every tab keeps its label', async () => {
  await render(<TabBar active="vault" onPress={() => {}} />);
  expect(screen.getByRole('tab', { name: 'Vault' })).toBeSelected();
  expect(screen.getByRole('tab', { name: 'Today' })).not.toBeSelected();
  for (const name of ['Today', 'Semester', 'Vault', 'Study', 'Settings']) expect(screen.getByText(name)).toBeTruthy();
});

test('pressing a tab reports its route name', async () => {
  const onPress = jest.fn();
  await render(<TabBar active="index" onPress={onPress} />);
  await fireEvent.press(screen.getByRole('tab', { name: 'Settings' }));
  expect(onPress).toHaveBeenCalledWith('settings');
});

test('every tab is the same size, whichever is active', async () => {
  await render(<TabBar active="study" onPress={() => {}} />);
  for (const tab of screen.getAllByRole('tab')) expect(tab).toHaveStyle({ flex: 1 });
});
