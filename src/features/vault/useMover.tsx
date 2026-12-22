import { useState } from 'react';
import { success } from '@/ui/haptics';
import { useSnack } from '@/ui/Snack';
import { acceptClass, moveFile, putBack } from './fileActions';
import { classLabel, whereLabel, type VaultClass, type VaultFile } from './model';
import { SortSheet, type Place } from './SortSheet';

/** Moving files, the same everywhere: opens the sheet, saves, says where it went, and offers an undo. */
export function useMover({ classes, files, onChanged }: { classes: VaultClass[]; files: VaultFile[]; onChanged: (moved?: { file: VaultFile; to: Place }) => void }) {
  const [file, setFile] = useState<VaultFile | null>(null);
  const snack = useSnack();

  async function finish(f: VaultFile, job: PromiseLike<{ error: unknown }>, to: Place, said: string) {
    const { error } = await job;
    if (error) return snack('That didn’t save. Check your connection and try again.');
    success();
    onChanged({ file: f, to });
    snack(said, {
      label: 'Undo',
      onPress: async () => {
        const back = await putBack(f.id, f);
        if (back.error) snack('Couldn’t undo that. You can move it again from here.');
        onChanged({ file: f, to: f });
      },
    });
  }

  const save = (f: VaultFile, to: Place) => {
    setFile(null);
    return finish(f, moveFile(f, to.class_id, to.folder), to, `Moved to ${whereLabel(to, classes)}`);
  };

  const accept = (f: VaultFile, classId: string) => {
    const c = classes.find((x) => x.id === classId);
    return finish(f, acceptClass(f, classId), { class_id: classId, folder: f.folder }, `Moved to ${classLabel(c)}`);
  };

  const home = file ? classes.find((c) => c.id === file.class_id) : undefined;
  const sheet = file ? (
    <SortSheet
      key={file.id}
      title={`Move “${file.title}”`}
      action="Move"
      classes={classes}
      files={files}
      value={{ class_id: home ? file.class_id : null, folder: home ? file.folder : 'unsorted' }}
      syllabusOf={file.doc_type === 'syllabus' && home ? classLabel(home) : null}
      onSave={(to) => save(file, to)}
      onClose={() => setFile(null)}
    />
  ) : null;

  return { move: setFile, accept, sheet };
}
