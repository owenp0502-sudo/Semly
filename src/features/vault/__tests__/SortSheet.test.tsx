import { fireEvent, render, screen } from '@testing-library/react-native';
import { ownFolders, toFolder, whereLabel, type VaultFile } from '../model';
import { SortSheet } from '../SortSheet';

const classes = [{ id: 'c1', code: 'PLS 2010', name: 'Intro' }, { id: 'c2', code: 'STA 1200', name: 'Stats' }];
const base = { title: 'Move “Lab 2”', action: 'Move', classes, files: [] as VaultFile[], onClose: () => {} };

test('picks a class and folder, and says the tutor learns from it', async () => {
  const onSave = jest.fn();
  await render(<SortSheet {...base} value={{ class_id: 'c1', folder: 'notes' }} onSave={onSave} />);
  expect(screen.getByText(/what Sem, your tutor, learns from/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: 'STA 1200' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Assignments' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Move: STA 1200, Assignments' }));
  expect(onSave).toHaveBeenCalledWith({ class_id: 'c2', folder: 'assignments' });
});

test('makes a new folder', async () => {
  const onSave = jest.fn();
  await render(<SortSheet {...base} value={{ class_id: 'c1', folder: 'notes' }} onSave={onSave} />);
  await fireEvent.press(screen.getByRole('button', { name: 'New folder' }));
  await fireEvent.changeText(screen.getByLabelText('New folder name'), '  Lab   reports ');
  await fireEvent.press(screen.getByRole('button', { name: 'Add' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Move: PLS 2010, Lab reports' }));
  expect(onSave).toHaveBeenCalledWith({ class_id: 'c1', folder: 'Lab reports' });
});

test('before an upload, Semly can decide all of it or just the folder', async () => {
  const onSave = jest.fn();
  await render(<SortSheet {...base} action="Use" allowAuto value={{ class_id: null, folder: 'unsorted', auto: true }} onSave={onSave} />);
  expect(screen.getByRole('radio', { name: 'Semly decides' }).props.accessibilityState.checked).toBe(true);
  await fireEvent.press(screen.getByRole('radio', { name: 'PLS 2010' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Use: PLS 2010' }));
  expect(onSave).toHaveBeenCalledWith({ class_id: 'c1', folder: 'unsorted' });
});

test('says a syllabus’s deadlines don’t move with it', async () => {
  await render(<SortSheet {...base} value={{ class_id: 'c1', folder: 'syllabus' }} syllabusOf="PLS 2010" onSave={() => {}} />);
  expect(screen.getByText('Deadlines from this syllabus stay in PLS 2010.')).toBeTruthy();
});

test('typed names reuse folders that already exist', () => {
  expect(toFolder('lectures', [])).toBe('lectures');
  expect(toFolder('LAB', ['Lab'])).toBe('Lab');
  expect(toFolder('Unsorted', [])).toBeNull();
  expect(toFolder('   ', [])).toBeNull();
  expect(ownFolders([{ folder: 'notes' }, { folder: 'Lab' }, { folder: 'unsorted' }, { folder: 'Lab' }])).toEqual(['Lab']);
  expect(whereLabel({ class_id: null, folder: 'notes' }, classes)).toBe('Unsorted');
});
