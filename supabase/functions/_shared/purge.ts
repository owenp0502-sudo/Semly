// Finds every stored file under a user's folder: <userId>/<fileId>/<page>. Pure: the lister is injected.
type Entry = { name: string; id: string | null };
type List = (prefix: string, offset: number) => Promise<Entry[]>;
export const PAGE = 100;

export async function allPaths(root: string, list: List): Promise<string[]> {
  const out: string[] = [];
  const walk = async (prefix: string) => {
    for (let offset = 0; ; offset += PAGE) {
      const rows = await list(prefix, offset);
      for (const r of rows) {
        const path = `${prefix}/${r.name}`;
        if (r.id === null) await walk(path); // folders have no id
        else out.push(path);
      }
      if (rows.length < PAGE) return;
    }
  };
  await walk(root);
  return out;
}
