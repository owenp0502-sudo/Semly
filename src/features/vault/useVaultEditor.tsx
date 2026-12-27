import { useState } from 'react';
import { View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { Button } from '@/ui/Button';
import { success } from '@/ui/haptics';
import { Field, Sheet, SheetRow } from '@/ui/Sheet';
import { useSnack } from '@/ui/Snack';
import { Text } from '@/ui/Text';
import { deleteFile, renameClass, renameFile, renameFolder } from './fileActions';
import { classLabel, FOLDERS, MAX_FOLDER, ownFolders, toFolder, whereLabel, type VaultClass, type VaultFile } from './model';
import { useMover } from './useMover';

type Open = { kind: 'file'; file: VaultFile } | { kind: 'class'; cls: VaultClass } | { kind: 'folder'; cls: VaultClass; folder: string } | null;

function FileSheet({ file, classes, onRename, onMove, onDelete, onClose }: { file: VaultFile; classes: VaultClass[]; onRename: (t: string) => void; onMove: () => void; onDelete: () => void; onClose: () => void }) {
  const [title, setTitle] = useState(file.title);
  const [sure, setSure] = useState(false);
  const home = classes.find((c) => c.id === file.class_id);
  if (sure)
    return (
      <Sheet title={`Delete “${file.title}”?`} onClose={onClose} footer={<View style={{ flexDirection: 'row', gap: 10 }}><Button label="Keep it" variant="secondary" onPress={() => setSure(false)} style={{ flex: 1 }} /><Button label="Delete for good" onPress={onDelete} style={{ flex: 1 }} /></View>}>
        <Text style={{ fontSize: 15, lineHeight: 22 }}>The file, its pages and its study guide are removed for good. This can’t be undone.{file.doc_type === 'syllabus' && home ? ` The deadlines it gave ${classLabel(home)} stay.` : ''}</Text>
      </Sheet>
    );
  const changed = !!title.trim() && title.trim() !== file.title;
  return (
    <Sheet title="Edit file" onClose={onClose} footer={<Button label="Save name" disabled={!changed} onPress={() => onRename(title.trim())} />}>
      <Field label="Name" value={title} onChangeText={setTitle} maxLength={120} selectTextOnFocus onSubmitEditing={() => changed && onRename(title.trim())} />
      <View>
        <SheetRow icon="move" label="Move it" note={`Now in ${whereLabel(file, classes)}`} onPress={onMove} />
        <SheetRow icon="trash" label="Delete it" onPress={() => setSure(true)} />
      </View>
    </Sheet>
  );
}

function ClassSheet({ cls, count, onSave, onDelete, onClose }: { cls: VaultClass; count: number; onSave: (code: string | null, name: string) => void; onDelete: () => void; onClose: () => void }) {
  const [code, setCode] = useState(cls.code ?? '');
  const [name, setName] = useState(cls.name);
  const [sure, setSure] = useState(false);
  if (sure)
    return (
      <Sheet title={`Delete ${classLabel(cls)}?`} onClose={onClose} footer={<View style={{ flexDirection: 'row', gap: 10 }}><Button label="Keep it" variant="secondary" onPress={() => setSure(false)} style={{ flex: 1 }} /><Button label="Delete class" onPress={onDelete} style={{ flex: 1 }} /></View>}>
        <Text style={{ fontSize: 15, lineHeight: 22 }}>Its deadlines, grading and rules are removed for good. {count ? `Its ${count === 1 ? 'file stays' : `${count} files stay`} in your vault under Unsorted.` : 'Any files stay in your vault under Unsorted.'}</Text>
      </Sheet>
    );
  const changed = !!name.trim() && (name.trim() !== cls.name || (code.trim() || null) !== cls.code);
  return (
    <Sheet title="Edit class" onClose={onClose} footer={<Button label="Save" disabled={!changed} onPress={() => onSave(code.trim() || null, name.trim())} />}>
      <Field label="Code" value={code} onChangeText={setCode} maxLength={20} placeholder="PLS 2010" autoCapitalize="characters" />
      <Field label="Name" value={name} onChangeText={setName} maxLength={100} />
      <SheetRow icon="trash" label="Delete this class" onPress={() => setSure(true)} />
    </Sheet>
  );
}

function FolderSheet({ folder, taken, onSave, onClose }: { folder: string; taken: string[]; onSave: (name: string) => void; onClose: () => void }) {
  const [name, setName] = useState(folder);
  const to = toFolder(name, taken);
  const joins = to && to !== folder && (taken.includes(to) || FOLDERS.some((f) => f.key === to));
  return (
    <Sheet title="Rename folder" onClose={onClose} footer={<Button label={joins ? 'Combine them' : 'Save'} disabled={!to || to === folder} onPress={() => onSave(to!)} />}>
      <Field label="Folder name" value={name} onChangeText={setName} maxLength={MAX_FOLDER} selectTextOnFocus />
      {joins ? <Text variant="sub" style={{ fontSize: 14, lineHeight: 20 }}>You already have a folder with that name. The files go in there together.</Text> : null}
    </Sheet>
  );
}

type Input = { classes: VaultClass[]; files: VaultFile[]; onChanged: () => void; onClassDeleted?: () => void };

/** Everything a student can change in the vault: a file's name, place or existence, and the names of classes and folders. */
export function useVaultEditor({ classes, files, onChanged, onClassDeleted }: Input) {
  const [open, setOpen] = useState<Open>(null);
  const mover = useMover({ classes, files, onChanged });
  const snack = useSnack();
  const close = () => setOpen(null);

  async function run(job: PromiseLike<{ error: unknown }>, said: string, undo?: () => PromiseLike<{ error: unknown }>) {
    close();
    const { error } = await job;
    if (error) return snack('That didn’t save. Check your connection and try again.');
    success();
    onChanged();
    snack(said, undo ? { label: 'Undo', onPress: async () => { if ((await undo()).error) snack('Couldn’t undo that.'); onChanged(); } } : undefined);
  }

  let sheet = mover.sheet;
  if (open?.kind === 'file') {
    const f = open.file;
    sheet = (
      <FileSheet key={f.id} file={f} classes={classes} onClose={close}
        onRename={(t) => run(renameFile(f.id, t), 'Name saved.', () => renameFile(f.id, f.title))}
        onMove={() => { close(); mover.move(f); }}
        onDelete={async () => {
          close();
          const r = await deleteFile(f);
          onChanged();
          snack(r === 'failed' ? 'The file wasn’t deleted. Try again.' : `“${f.title}” is deleted.`);
        }} />
    );
  } else if (open?.kind === 'class') {
    const c = open.cls;
    sheet = (
      <ClassSheet key={c.id} cls={c} count={files.filter((f) => f.class_id === c.id).length} onClose={close}
        onSave={(code, name) => run(renameClass(c.id, code, name), 'Class saved.', () => renameClass(c.id, c.code, c.name))}
        onDelete={async () => {
          close();
          const { error } = await supabase.from('classes').delete().eq('id', c.id);
          if (error) return snack('The class wasn’t deleted. Try again.');
          onChanged();
          snack(`${classLabel(c)} is deleted.`);
          onClassDeleted?.();
        }} />
    );
  } else if (open?.kind === 'folder') {
    const { cls, folder } = open;
    const ids = files.filter((f) => f.class_id === cls.id && f.folder === folder).map((f) => f.id);
    sheet = <FolderSheet key={folder} folder={folder} taken={ownFolders(files.filter((f) => f.class_id === cls.id))} onClose={close} onSave={(to) => run(renameFolder(ids, to), 'Folder saved.', () => renameFolder(ids, folder))} />;
  }

  return {
    sheet,
    move: mover.move,
    accept: mover.accept,
    edit: (file: VaultFile) => setOpen({ kind: 'file', file }),
    editClass: (cls: VaultClass) => setOpen({ kind: 'class', cls }),
    editFolder: (cls: VaultClass, folder: string) => setOpen({ kind: 'folder', cls, folder }),
  };
}
