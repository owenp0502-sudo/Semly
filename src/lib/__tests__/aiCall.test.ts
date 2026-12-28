import { geminiJson, LITE, MODELS, readWithBackup } from '../../../supabase/functions/_shared/aiCall';
import { allPaths, PAGE } from '../../../supabase/functions/_shared/purge';

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(body) }] } }] }) }) as unknown as Response;
const bad = (status: number) => ({ ok: false, status, text: async () => 'busy' }) as unknown as Response;
const run = (answers: (Response | Error)[], now = () => 0) => {
  const urls: string[] = [];
  const fetch = jest.fn(async (u: string) => {
    urls.push(String(u).match(/models\/([^:]+)/)![1]);
    const a = answers.shift()!;
    if (a instanceof Error) throw a;
    return a;
  });
  return { urls, p: geminiJson([{ text: 'x' }], 'k', {}, { fetch: fetch as never, sleep: async () => {}, now }) };
};

test('an overloaded model is tried again, then the backups', async () => {
  const r = run([bad(503), bad(503), bad(429), ok({ a: 1 })]);
  await expect(r.p).resolves.toEqual({ a: 1 });
  expect(r.urls).toEqual([MODELS[0], MODELS[0], MODELS[1], MODELS[2]]);
});

test('a bad request is not repeated', async () => {
  const r = run([bad(400), ok({})]);
  await expect(r.p).rejects.toThrow('ai_error 400');
  expect(r.urls).toHaveLength(1);
});

test('a dropped connection or broken JSON moves on', async () => {
  const broken = { ok: true, status: 200, json: async () => ({ candidates: [] }) } as unknown as Response;
  await expect(run([new Error('reset'), broken, ok({ b: 2 })]).p).resolves.toEqual({ b: 2 });
});

test('gives up with the last error, and stops once time runs out', async () => {
  await expect(run([bad(503), bad(503), bad(503), bad(503)]).p).rejects.toThrow('ai_error 503');
  let t = 0;
  const r = run([bad(503), ok({})], () => (t += 70_000));
  await expect(r.p).rejects.toThrow('ai_error 503');
});

test('finds every stored file, across folders and pages of results', async () => {
  const many = Array.from({ length: PAGE + 2 }, (_, i) => ({ name: `${i}.jpg`, id: `x${i}` }));
  const tree: Record<string, { name: string; id: string | null }[]> = { u: [{ name: 'f1', id: null }, { name: 'f2', id: null }], 'u/f1': [{ name: 'a.pdf', id: '1' }], 'u/f2': many };
  const paths = await allPaths('u', async (p, o) => (tree[p] ?? []).slice(o, o + PAGE));
  expect(paths).toHaveLength(PAGE + 3);
  expect(paths).toContain('u/f1/a.pdf');
  expect(paths).toContain(`u/f2/${PAGE + 1}.jpg`);
});

test('a model that is out of free requests is not asked twice', async () => {
  const r = run([bad(429), ok({ a: 1 })]);
  await expect(r.p).resolves.toEqual({ a: 1 });
  expect(r.urls).toEqual([MODELS[0], MODELS[1]]);
});

test('a model that hangs is dropped, and the quick one answers', async () => {
  const urls: string[] = [];
  const fetch = jest.fn((u: string) => {
    urls.push(String(u).match(/models\/([^:]+)/)![1]);
    return urls.length === 1 ? new Promise<Response>(() => {}) : Promise.resolve(ok({ a: 1 }));
  });
  const p = geminiJson([{ text: 'x' }], 'k', { tryMs: 20 }, { fetch: fetch as never, sleep: async () => {}, now: () => 0 });
  await expect(p).resolves.toEqual({ a: 1 });
  expect(urls).toEqual([MODELS[0], MODELS[2]]);
});

describe('reading a file with a backup', () => {
  const by = (answer: (model: string) => Promise<Response>) => ({ fetch: ((u: string) => answer(String(u).match(/models\/([^:]+)/)![1])) as never, sleep: async () => {}, now: () => 0 });
  const never = () => new Promise<Response>(() => {});
  const soon = (r: Response, ms: number) => new Promise<Response>((ok_) => setTimeout(() => ok_(r), ms));
  test('the careful model wins when it answers in time, even after the quick one', async () => {
    await expect(readWithBackup([], 'k', 100, undefined, by((m) => (m === LITE ? soon(ok('quick'), 1) : soon(ok('careful'), 20))))).resolves.toBe('careful');
  });
  test('the quick one steps in when the careful one hangs or fails', async () => {
    await expect(readWithBackup([], 'k', 10, undefined, by((m) => (m === LITE ? soon(ok('quick'), 30) : never())))).resolves.toBe('quick');
    await expect(readWithBackup([], 'k', 100, undefined, by((m) => (m === LITE ? soon(ok('quick'), 5) : Promise.resolve(bad(400)))))).resolves.toBe('quick');
  });
  test('when both fail, it says so', async () => {
    await expect(readWithBackup([], 'k', 5, undefined, by(async () => bad(503)))).rejects.toThrow('ai_error 503');
  });
});
