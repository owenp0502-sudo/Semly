import { fireEvent, render, screen } from '@testing-library/react-native';
import { TabBar } from '../TabBar';
import { tabForPath } from '../tabs';

test('renders the four tabs with accessible names', async () => {
  await render(<TabBar active="index" onPress={() => {}} />);
  for (const name of ['Home', 'Semester', 'Vault', 'Study']) {
    expect(screen.getByRole('tab', { name })).toBeTruthy();
  }
});

test('only the active tab is selected, and every tab keeps its label', async () => {
  await render(<TabBar active="vault" onPress={() => {}} />);
  expect(screen.getByRole('tab', { name: 'Vault' })).toBeSelected();
  expect(screen.getByRole('tab', { name: 'Home' })).not.toBeSelected();
  for (const name of ['Home', 'Semester', 'Vault', 'Study']) expect(screen.getByText(name)).toBeTruthy();
});

test('pressing a tab reports its route name', async () => {
  const onPress = jest.fn();
  await render(<TabBar active="index" onPress={onPress} />);
  await fireEvent.press(screen.getByRole('tab', { name: 'Study' }));
  expect(onPress).toHaveBeenCalledWith('study');
});

test('every tab is the same size, whichever is active', async () => {
  await render(<TabBar active="study" onPress={() => {}} />);
  for (const tab of screen.getAllByRole('tab')) expect(tab).toHaveStyle({ flex: 1 });
});

test('on a menu page such as Settings no tab is lit', async () => {
  expect(tabForPath('/settings')).toBeNull();
  expect(tabForPath('/')).toBe('index');
  await render(<TabBar active={null} onPress={() => {}} />);
  for (const tab of screen.getAllByRole('tab')) expect(tab).not.toBeSelected();
});
