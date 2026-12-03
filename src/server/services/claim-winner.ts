import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import { Claim } from "@/server/models";
import { audit, type AuditActor } from "./audit";

/**
 * The team confirms (or un-confirms) the winner of a Lucky Draw entry. Only Lucky Draw claims can be changed this way:
 * a gift is claimed automatically when it is won.
 */
export async function setLuckyWinner(claimId: string, winner: boolean, actor: AuditActor, now = new Date()): Promise<{ status: "pending" | "claimed" }> {
  if (!mongoose.isValidObjectId(claimId)) throw new AppError("NOT_FOUND", "Not found.", 404);
  const claim = await Claim.findOneAndUpdate(
    { _id: claimId, type: "LUCKY", status: winner ? "pending" : "claimed" },
    winner ? { $set: { status: "claimed", claimedAt: now, claimedBy: actor.id } } : { $set: { status: "pending" }, $unset: { claimedAt: "", claimedBy: "" } },
    { returnDocument: "after" },
  );
  if (!claim) {
    const existing = await Claim.findOne({ _id: claimId, type: "LUCKY" }).select("status");
    if (!existing) throw new AppError("NOT_FOUND", "This Lucky Draw entry was not found.", 404);
    return { status: existing.status as "pending" | "claimed" }; // already in the requested state
  }
  await audit({ actor, action: winner ? "claim.confirm_winner" : "claim.unconfirm_winner", entity: "claim", entityId: claimId });
  return { status: claim.status as "pending" | "claimed" };
}
