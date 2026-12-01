import { timingSafeEqual } from "node:crypto";
import { AppError, handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { expireClaims } from "@/server/jobs/expire-claims";
import { processOutbox } from "@/server/jobs/outbox";

export const runtime = "nodejs";

function authorised(req: Request): boolean {
  const secret = process.env.OUTBOX_SECRET;
  if (!secret || secret.length < 16) return false;
  const given = req.headers.get("x-outbox-secret") ?? req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Called by a scheduler (for example Vercel Cron) every minute. Secret-protected; not for browsers.
 * Runs the integration queue and the expired-reward sweep.
 */
const run = handle(async (requestId, req: Request) => {
  if (!authorised(req)) throw new AppError("UNAUTHENTICATED", "Not allowed.", 401);
  await connectDb();
  const outbox = await processOutbox(25);
  const sweep = await expireClaims();
  return ok({ outbox, expired: sweep.expired }, requestId);
});

export const GET = run;
export const POST = run;
