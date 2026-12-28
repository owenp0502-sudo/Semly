// One Gemini JSON call that survives overloads. Pure enough for Jest: fetch and sleep are injected.
/** Free tier: about 20 requests a day on each Flash model, about 500 on Flash-Lite. Reading files gets Flash; Ask starts on Lite. */
export const LITE = 'gemini-3.5-flash-lite';
export const MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', LITE];

/** Worth another try, maybe on another model: rate limits, overloads, server hiccups, a retired model. */
const RETRY = new Set([404, 429, 500, 502, 503, 504]);
/** Everything has to end before the function's own limit (150 s), or the student is left waiting on nothing. */
const BUDGET_MS = 125_000;
/** A model that hasn't answered by now is stuck, not slow. */
const TRY_MS = 75_000;
const TIMEOUT = 'took too long';

type Opts = { preferred?: string; tryMs?: number; /** Ask only these */ models?: string[] };

type Deps = { fetch: typeof fetch; sleep: (ms: number) => Promise<void>; now: () => number };
const real: Deps = { fetch: (...a) => fetch(...a), sleep: (ms) => new Promise((r) => setTimeout(r, ms)), now: () => Date.now() };

export async function geminiJson(parts: unknown[], key: string, { preferred, tryMs = TRY_MS, models: only }: Opts = {}, deps: Deps = real): Promise<unknown> {
  const models = only ?? (preferred ? [preferred, ...MODELS.filter((m) => m !== preferred)] : MODELS);
  // The best model gets a second chance after a short wait; the others are backups
  const plan = [{ model: models[0], wait: 0 }, { model: models[0], wait: 1500 }, ...models.slice(1).map((model) => ({ model, wait: 500 }))];
  const start = deps.now();
  let last = 'ai_error: no answer';
  const spent = new Set<string>(); // out of free requests; asking the same model again only wastes time
  for (const { model, wait } of plan) {
    if (spent.has(model)) continue;
    const left = BUDGET_MS - (deps.now() - start) - wait;
    if (left < 3000) break;
    if (wait) await deps.sleep(wait);
    // The clock covers the whole answer, not only its first byte
    const stop = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tooLong = new Promise<never>((_, reject) => { timer = setTimeout(() => { reject(new Error(TIMEOUT)); stop.abort(); }, Math.min(tryMs, left)); });
    try {
      const { res, text } = await Promise.race([tooLong, (async () => {
        const res = await deps.fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json' } }),
          signal: stop.signal,
        });
        if (!res.ok) return { res, text: await res.text() };
        const body = await res.json();
        return { res, text: (body?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('') };
      })()]);
      if (!res.ok) {
        last = `ai_error ${res.status} (${model}): ${text.slice(0, 300)}`;
        if (res.status === 429 || res.status === 404) spent.add(model);
        if (RETRY.has(res.status)) continue;
        break;
      }
      try {
        return JSON.parse(text);
      } catch {
        last = `ai_error bad json (${model})`;
      }
    } catch (e) {
      const stuck = e instanceof Error && e.message === TIMEOUT;
      last = stuck ? `ai_error timeout (${model})` : `ai_error network (${model}): ${String(e)}`;
      // When one big model hangs the other usually does too, so go straight to the quick one
      if (stuck) MODELS.filter((m) => m !== LITE || model === LITE).forEach((m) => spent.add(m));
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(last);
}

/**
 * Reading a file: the careful model gets `patience` ms, while the quick one reads the same thing in case it's needed.
 * On busy days the careful model can hang for minutes; the student never waits that long.
 */
export async function readWithBackup(parts: unknown[], key: string, patience: number, best: string | undefined, deps: Deps = real): Promise<unknown> {
  const careful = geminiJson(parts, key, { models: best ? [best] : MODELS.filter((m) => m !== LITE) }, deps);
  const quick = geminiJson(parts, key, { models: [LITE] }, deps);
  quick.catch(() => {}); // only matters if it's needed
  const late = Symbol('late');
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const first = await Promise.race([careful, new Promise((r) => { timer = setTimeout(() => r(late), patience); })]);
    if (first !== late) return first;
  } catch {
    return quick;
  } finally {
    clearTimeout(timer);
  }
  // Too slow: whichever is ready first now, and the other if that one failed
  return Promise.any([careful, quick]).catch(() => quick);
}
