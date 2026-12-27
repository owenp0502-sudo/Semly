import { fireEvent, render, screen } from '@testing-library/react-native';
import { VaultList } from '../VaultList';
import type { VaultFile } from '../model';

const f = (over: Partial<VaultFile>): VaultFile => ({
  id: 'x', title: 'File', class_id: null, suggested_class_id: null, folder: 'unsorted', doc_type: 'other', topics: [],
  status: 'ready', created_at: '2027-02-01T00:00:00Z', storage_path: null, page_paths: [], mime: 'text/plain', file_date: null, sorted_by: 'semly', ...over,
});
const classes = [{ id: 'c1', code: 'PLS 2010', name: 'Intro to Political Science' }];
const files = [
  f({ id: 'u1', title: 'Lecture 7 photo', suggested_class_id: 'c1', doc_type: 'lecture' }),
  f({ id: 'a', title: 'Federalism notes', class_id: 'c1', folder: 'notes', topics: ['federalism'] }),
  f({ id: 'b', title: 'Problem set 6', class_id: 'c1', folder: 'assignments' }),
];

const edits = { onEdit: () => {}, onEditClass: () => {}, onEditFolder: () => {} };

test('Unsorted offers the suggested class in one tap', async () => {
  const onAccept = jest.fn();
  await render(<VaultList classes={classes} files={files} query="" onAccept={onAccept} onOpen={() => {}} onMove={() => {}} {...edits} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Is this PLS 2010?' }));
  expect(onAccept).toHaveBeenCalledWith(files[0], 'c1');
});

test('search keeps only matching files', async () => {
  await render(<VaultList classes={classes} files={files} query="federal" onAccept={() => {}} onOpen={() => {}} onMove={() => {}} {...edits} />);
  expect(screen.getByText('Federalism notes')).toBeTruthy();
  expect(screen.queryByText('Problem set 6')).toBeNull();
  expect(screen.queryByText('Lecture 7 photo')).toBeNull();
});

test('any file can be edited, and folders the student made are listed', async () => {
  const onEdit = jest.fn();
  const lab = f({ id: 'l', title: 'Lab 2', class_id: 'c1', folder: 'Lab reports' });
  await render(<VaultList classes={classes} files={[...files, lab]} query="" onAccept={() => {}} onOpen={() => {}} onMove={() => {}} {...edits} onEdit={onEdit} />);
  expect(screen.getByText('Lab reports (1)')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Edit Lab 2' }));
  expect(onEdit).toHaveBeenCalledWith(lab);
});
