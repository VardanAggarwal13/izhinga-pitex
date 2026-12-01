import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number = 400,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const newRequestId = () => randomUUID();

export function ok<T>(data: T, requestId: string = newRequestId(), init?: ResponseInit) {
  return NextResponse.json({ data, requestId }, init);
}

export function fail(code: string, message: string, status: number, requestId: string = newRequestId()) {
  return NextResponse.json({ error: { code, message }, requestId }, { status });
}

/** Wrap a route handler: maps AppError / ZodError / unknown errors to the standard envelope. */
export function handle<A extends unknown[]>(
  fn: (requestId: string, ...args: A) => Promise<Response>,
): (...args: A) => Promise<Response> {
  return async (...args: A) => {
    const requestId = newRequestId();
    try {
      return await fn(requestId, ...args);
    } catch (e) {
      if (e instanceof AppError) return fail(e.code, e.message, e.status, requestId);
      if (e instanceof ZodError) return fail("INVALID_INPUT", "Invalid request.", 400, requestId);
      // Server-side log only (never sent to the client). Message and top stack frame help diagnose; no request data.
      console.error(`[${requestId}] unhandled`, e instanceof Error ? `${e.name}: ${e.message}\n${e.stack?.split("\n").slice(1, 4).join("\n")}` : "error");
      return fail("UNAVAILABLE", "Temporarily unavailable. Please try again.", 503, requestId);
    }
  };
}

/**
 * Best-effort client IP for rate limiting. The LEFTMOST X-Forwarded-For entry is client-controlled, so
 * it is never used. We take the platform header when present (Vercel sets x-vercel-forwarded-for and
 * x-real-ip itself), otherwise the entry added by our own trusted proxy: counting from the right,
 * skipping TRUSTED_PROXY_HOPS-1 hops (default 1: the last entry).
 */
export function getClientIp(req: Request): string {
  const platform = req.headers.get("x-vercel-forwarded-for") ?? req.headers.get("x-real-ip");
  if (platform) return platform.split(",")[0].trim();
  const parts = (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const hops = Math.max(1, Number(process.env.TRUSTED_PROXY_HOPS ?? 1));
  return parts[Math.max(0, parts.length - hops)] ?? "unknown";
}

/**
 * CSRF defence for cookie-authenticated mutations: the Origin header (when present) must match
 * this app's host. Same-site SameSite=Lax cookies plus this check blocks cross-site form posts.
 */
export function assertSameOrigin(req: Request): void {
  const origin = req.headers.get("origin");
  if (!origin) return; // non-browser clients / same-origin GET-style fetches
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new AppError("FORBIDDEN", "Bad origin.", 403);
  }
  if (originHost !== host) throw new AppError("FORBIDDEN", "Cross-site request blocked.", 403);
}

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

/**
 * Small in-memory limiter (per server instance). Good as a first line of defence;
 * persistent limits live in the database.
 */
export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): void {
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  b.count += 1;
  if (b.count > limit) throw new AppError("RATE_LIMITED", "Too many requests. Please wait and try again.", 429);
}
