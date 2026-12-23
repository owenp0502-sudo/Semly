// One Gemini JSON call that survives overloads. Pure enough for Jest: fetch and sleep are injected.
/** Free tier: about 20 requests a day on each Flash model, about 500 on Flash-Lite. Reading files gets Flash; Ask starts on Lite. */
export const LITE = 'gemini-3.5-flash-lite';
export const MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', LITE];

/** Worth another try, maybe on another model: rate limits, overloads, server hiccups, a retired model. */
const RETRY = new Set([404, 429, 500, 502, 503, 504]);
/** Stop starting new tries after this long, so the function answers before its own time limit. */
const BUDGET_MS = 60_000;

type Deps = { fetch: typeof fetch; sleep: (ms: number) => Promise<void>; now: () => number };
const real: Deps = { fetch: (...a) => fetch(...a), sleep: (ms) => new Promise((r) => setTimeout(r, ms)), now: () => Date.now() };

export async function geminiJson(parts: unknown[], key: string, preferred?: string, deps: Deps = real): Promise<unknown> {
  const models = preferred ? [preferred, ...MODELS.filter((m) => m !== preferred)] : MODELS;
  // The best model gets a second chance after a short wait; the others are backups
  const plan = [{ model: models[0], wait: 0 }, { model: models[0], wait: 1500 }, ...models.slice(1).map((model) => ({ model, wait: 500 }))];
  const start = deps.now();
  let last = 'ai_error: no answer';
  const spent = new Set<string>(); // out of free requests; asking the same model again only wastes time
  for (const { model, wait } of plan) {
    if (spent.has(model)) continue;
    if (deps.now() - start > BUDGET_MS) break;
    if (wait) await deps.sleep(wait);
    let res: Response;
    try {
      res = await deps.fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json' } }),
      });
    } catch (e) {
      last = `ai_error network (${model}): ${String(e)}`;
      continue;
    }
    if (!res.ok) {
      last = `ai_error ${res.status} (${model}): ${(await res.text()).slice(0, 300)}`;
      if (res.status === 429 || res.status === 404) spent.add(model);
      if (RETRY.has(res.status)) continue;
      throw new Error(last);
    }
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
    try {
      return JSON.parse(text);
    } catch {
      last = `ai_error bad json (${model})`;
    }
  }
  throw new Error(last);
}
