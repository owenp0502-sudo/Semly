import { fireEvent, render, screen } from '@testing-library/react-native';
import { VaultList } from '../VaultList';
import type { VaultFile } from '../model';

const f = (over: Partial<VaultFile>): VaultFile => ({
  id: 'x', title: 'File', class_id: null, suggested_class_id: null, folder: 'unsorted', doc_type: 'other', topics: [],
  status: 'ready', created_at: '2027-02-01T00:00:00Z', storage_path: null, page_paths: [], mime: 'text/plain', file_date: null, ...over,
});
const classes = [{ id: 'c1', code: 'PLS 2010', name: 'Intro to Political Science' }];
const files = [
  f({ id: 'u1', title: 'Lecture 7 photo', suggested_class_id: 'c1', doc_type: 'lecture' }),
  f({ id: 'a', title: 'Federalism notes', class_id: 'c1', folder: 'notes', topics: ['federalism'] }),
  f({ id: 'b', title: 'Problem set 6', class_id: 'c1', folder: 'assignments' }),
];

test('Unsorted offers the suggested class in one tap', async () => {
  const onAccept = jest.fn();
  await render(<VaultList classes={classes} files={files} query="" onAccept={onAccept} onOpen={() => {}} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Is this PLS 2010?' }));
  expect(onAccept).toHaveBeenCalledWith(files[0], 'c1');
});

test('search keeps only matching files', async () => {
  await render(<VaultList classes={classes} files={files} query="federal" onAccept={() => {}} onOpen={() => {}} />);
  expect(screen.getByText('Federalism notes')).toBeTruthy();
  expect(screen.queryByText('Problem set 6')).toBeNull();
  expect(screen.queryByText('Lecture 7 photo')).toBeNull();
});
