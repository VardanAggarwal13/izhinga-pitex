import mongoose from "mongoose";
import { AuditLog, Claim } from "@/server/models";

// Rewards no longer expire: a gift is claimed when it is won and a Lucky Draw entry waits for the team to confirm the winner.
const STALL_CLAIMABLE: string[] = [];

/**
 * Expire unclaimed stall rewards past their deadline. Each claim is handled in its own transaction using a compare-and-set on status,
 * so a redemption racing the sweep ends with exactly one winner. Safe to run concurrently.
 */
export async function expireClaims(now = new Date(), limit = 200): Promise<{ expired: number }> {
  let expired = 0;
  for (let i = 0; i < limit; i++) {
    const session = await mongoose.startSession();
    let handled = false;
    try {
      await session.withTransaction(async () => {
        handled = false; // the callback can be retried by the driver
        const claim = await Claim.findOneAndUpdate(
          { status: "pending", expiresAt: { $lte: now }, type: { $in: STALL_CLAIMABLE } },
          { $set: { status: "expired" } },
          { session, returnDocument: "after" },
        );
        if (!claim) return;
        handled = true;
        await AuditLog.create(
          [{ actorLabel: "system", action: "claim.expire", entity: "claim", entityId: String(claim._id), diff: { type: claim.type } }],
          { session },
        );
      });
    } finally {
      await session.endSession();
    }
    if (!handled) break;
    expired++;
  }
  return { expired };
}
