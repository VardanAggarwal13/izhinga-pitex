import { Claim, Coupon, Outbox } from "@/server/models";
import { getIntegrations } from "@/server/integrations";
import type { Integrations } from "@/server/integrations/types";

export const MAX_ATTEMPTS = 5;
const STUCK_MS = 5 * 60 * 1000;
const backoffMs = (attempts: number) => Math.min(30_000 * 2 ** (attempts - 1), 60 * 60 * 1000);

export type OutboxResult = { done: number; failed: number; retried: number; skipped: number };

type EventDoc = { _id: unknown; eventId: string; type: string; payload?: { claimId?: string }; attempts: number };

async function dispatch(ev: EventDoc, p: Integrations): Promise<void> {
  const claimId = ev.payload?.claimId;
  if (!claimId) throw new PermanentError("event has no claim");
  const now = new Date();

  if (ev.type === "COUPON_ISSUE") {
    const coupon = await Coupon.findOne({ claimId });
    if (!coupon) throw new PermanentError("coupon record missing");
    const { externalId } = await p.coupon.issue({ claimId, idempotencyKey: ev.eventId, amountPaise: coupon.amountPaise });
    await Coupon.updateOne({ _id: coupon._id }, { $set: { status: "issued", externalId } });
    await Claim.updateOne({ _id: claimId, status: "pending" }, { $set: { status: "claimed", claimedAt: now } });
    await Outbox.updateOne({ _id: ev._id }, { $set: { externalRef: externalId } });
  } else if (ev.type === "MILES_CREDIT") {
    const { externalId } = await p.miles.credit({ claimId, idempotencyKey: ev.eventId });
    await Claim.updateOne({ _id: claimId, status: "pending" }, { $set: { status: "claimed", claimedAt: now } });
    await Outbox.updateOne({ _id: ev._id }, { $set: { externalRef: externalId } });
  } else {
    throw new PermanentError(`unknown event type ${ev.type}`);
  }
}

class PermanentError extends Error {}

/**
 * Process queued integration events (Spec §9): at most once per event, retried with backoff using the
 * same idempotency key, and surfaced as failed after MAX_ATTEMPTS. Safe to run concurrently.
 */
export async function processOutbox(
  limit: number,
  opts: { now?: Date; providers?: Integrations | null } = {},
): Promise<OutboxResult> {
  const now = opts.now ?? new Date();
  const providers = opts.providers === undefined ? getIntegrations() : opts.providers;
  const result: OutboxResult = { done: 0, failed: 0, retried: 0, skipped: 0 };

  if (!providers) {
    result.skipped = await Outbox.countDocuments({ status: "pending" });
    return result;
  }

  for (let i = 0; i < limit; i++) {
    // Atomically take one event so concurrent workers never process the same one.
    const ev = await Outbox.findOneAndUpdate(
      {
        $or: [
          { status: "pending", nextAttemptAt: { $lte: now } },
          { status: "processing", lockedAt: { $lte: new Date(now.getTime() - STUCK_MS) } },
        ],
      },
      { $set: { status: "processing", lockedAt: now } },
      { sort: { nextAttemptAt: 1 }, returnDocument: "after" },
    );
    if (!ev) break;

    try {
      await dispatch(ev, providers);
      await Outbox.updateOne({ _id: ev._id }, { $set: { status: "done" }, $unset: { lockedAt: "", lastError: "" } });
      result.done++;
    } catch (e) {
      const attempts = ev.attempts + 1;
      const message = (e instanceof Error ? e.message : "error").slice(0, 300);
      const permanent = e instanceof PermanentError || attempts >= MAX_ATTEMPTS;
      if (permanent) {
        await Outbox.updateOne({ _id: ev._id }, { $set: { status: "failed", attempts, lastError: message }, $unset: { lockedAt: "" } });
        const claimId = ev.payload?.claimId;
        if (claimId) {
          await Claim.updateOne({ _id: claimId, status: "pending" }, { $set: { status: "failed" } });
          if (ev.type === "COUPON_ISSUE") await Coupon.updateOne({ claimId }, { $set: { status: "failed" } });
        }
        result.failed++;
      } else {
        await Outbox.updateOne(
          { _id: ev._id },
          { $set: { status: "pending", attempts, lastError: message, nextAttemptAt: new Date(now.getTime() + backoffMs(attempts)) }, $unset: { lockedAt: "" } },
        );
        result.retried++;
      }
    }
  }
  return result;
}
