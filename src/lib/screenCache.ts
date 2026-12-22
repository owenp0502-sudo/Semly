/** Last data each tab showed, so switching tabs is instant. Memory only; cleared when the account changes. */
const store = new Map<string, unknown>();

export const readCache = <T,>(key: string): T | undefined => store.get(key) as T | undefined;
export const writeCache = <T,>(key: string, value: T): void => void store.set(key, value);
export const clearCache = (): void => store.clear();
