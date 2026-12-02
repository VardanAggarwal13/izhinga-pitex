/**
 * Tiny in-memory cache for read-mostly values (counts, drop-down lists). One copy per server instance,
 * so it only softens bursts (several admins, auto-refresh) and never needs invalidating: entries expire fast.
 * Concurrent callers share one in-flight computation.
 */
const store = new Map<string, { at: number; value: Promise<unknown> }>();

export function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as Promise<T>;
  const value = load().catch((e) => {
    store.delete(key); // never keep a failure
    throw e;
  });
  store.set(key, { at: Date.now(), value });
  if (store.size > 500) store.delete(store.keys().next().value as string);
  return value;
}
