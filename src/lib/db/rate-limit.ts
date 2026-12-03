import mongoose from "mongoose";
import { AppError } from "@/lib/http";

/**
 * Rate limit shared by every server instance (the in-memory one in http.ts only counts requests that happen to land on
 * the same instance, which on a serverless host is a fraction of them). Fixed window: one small document per
 * key and window, bumped atomically; a TTL index deletes old windows by itself. Costs one database write per call,
 * so it is used only where abuse matters (registration, sign-in).
 */
const COLLECTION = "rate_limits";
let indexReady: Promise<unknown> | null = null;

export async function rateLimitShared(key: string, limit: number, windowMs: number, now = Date.now()): Promise<void> {
  const col = mongoose.connection.collection(COLLECTION);
  indexReady ??= col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch(() => {
    indexReady = null;
  });
  const windowIndex = Math.floor(now / windowMs);
  const doc = await col.findOneAndUpdate(
    { _id: `${key}:${windowIndex}` as unknown as mongoose.Types.ObjectId },
    { $inc: { n: 1 }, $setOnInsert: { expiresAt: new Date((windowIndex + 2) * windowMs) } },
    { upsert: true, returnDocument: "after" },
  );
  if ((doc?.n ?? 1) > limit) {
    throw new AppError("RATE_LIMITED", "Too many attempts. Please wait a few minutes and try again.", 429);
  }
}
