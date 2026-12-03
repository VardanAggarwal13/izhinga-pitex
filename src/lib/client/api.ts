import { DEFAULT_SLUG } from "./paths";
import { forgetStep, rememberStep } from "./resume";

/** The campaign slug from /c/<slug>/..., so the server can reject a session from another campaign. */
function campaignHeader(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const m = window.location.pathname.match(/^\/c\/([^/]+)/);
  // Clean addresses (/, /register, ...) belong to the default campaign.
  const path = window.location.pathname;
  const isParticipantPage = /^\/(register|activities|spin|reward|rewards|about)?\/?$/.test(path);
  if (m) return { "x-campaign-slug": decodeURIComponent(m[1]) };
  return isParticipantPage ? { "x-campaign-slug": DEFAULT_SLUG } : {};
}

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Typed fetch for our `{data, requestId}` / `{error}` envelope. Network failures become code "OFFLINE". */
export async function api<T>(path: string, init: { method?: string; json?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: init.method ?? (init.json !== undefined ? "POST" : "GET"),
      headers: { "content-type": "application/json", ...campaignHeader() },
      body: init.json !== undefined ? JSON.stringify(init.json) : undefined,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiError("OFFLINE", "You appear to be offline. Check your connection and try again.", 0);
  }
  const payload = await res.json().catch(() => null);
  // Keep the "where to resume" note in step with what the server says about this visitor.
  if (path.startsWith("/api/me")) {
    if (res.status === 401 || (res.ok && payload?.data === null)) forgetStep();
    else if (res.ok && payload?.data?.participant) rememberStep(payload.data);
  } else if (res.ok && payload?.data?.state?.participant) rememberStep(payload.data.state);
  if (!res.ok || payload?.error) {
    throw new ApiError(payload?.error?.code ?? "ERROR", payload?.error?.message ?? "Something went wrong. Please try again.", res.status);
  }
  return payload.data as T;
}

const inflight = new Map<string, Promise<unknown>>();
const remembered = new Map<string, { at: number; value: unknown }>();

/**
 * GET that never repeats itself needlessly.
 *  - Calls made while an identical request is still in flight share it (page effects that run twice, or two
 *    components asking for the same thing).
 *  - With `ttlMs`, the answer is also remembered for that long, for data that does not change during a visit
 *    (for example the campaign's links and terms).
 * Use plain api() for anything that must be fresh after an action.
 */
export function apiShared<T>(path: string, ttlMs = 0): Promise<T> {
  const key = path;
  const hit = remembered.get(key);
  if (ttlMs > 0 && hit && Date.now() - hit.at < ttlMs) return Promise.resolve(hit.value as T);
  const running = inflight.get(key);
  if (running) return running as Promise<T>;
  const p = api<T>(path)
    .then((value) => {
      if (ttlMs > 0) remembered.set(key, { at: Date.now(), value });
      return value;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

/** Synchronously read a remembered answer if it is still fresh (avoids a Loading flash on mount). */
export function peekShared<T>(path: string, ttlMs = 0): T | null {
  const hit = remembered.get(path);
  if (!hit) return null;
  if (ttlMs > 0 && Date.now() - hit.at >= ttlMs) return null;
  return hit.value as T;
}

/** Seed a remembered answer (for example from an auth response) so the next page renders immediately. */
export function seedShared<T>(path: string, value: T) {
  remembered.set(path, { at: Date.now(), value });
}

/** Forget remembered answers (after something they describe has changed). */
export function forgetShared(prefix = "") {
  for (const k of remembered.keys()) if (k.startsWith(prefix)) remembered.delete(k);
}

/** "5 Dec 2026, 4:30 pm" in IST (the UI shows IST; the API speaks UTC ISO strings). */
export function formatIst(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso));
}
