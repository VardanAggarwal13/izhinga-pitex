import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import { claimToken, hashToken } from "@/lib/crypto/tokens";
import { AuditLog, Claim, Inventory, Participant } from "@/server/models";

/** Rewards handed over physically at the stall. COUPON and MILES are issued digitally via integrations. */
const STALL_REDEEMABLE = ["GIFT", "LUCKY"];
const DISPLAY_CODE = /^PX-[0-9A-Z]{4}-[0-9A-Z]{4}$/;

export type RedeemInput = { token: string; staffId: string; campaignId: string; now?: Date };
export type RedeemResult = { status: "redeemed" | "already_claimed"; claimId: string };

async function findByToken(raw: string, campaignId: string, session?: mongoose.ClientSession) {
  const t = String(raw ?? "").trim();
  if (!t) return null;
  const upper = t.toUpperCase();
  const q = DISPLAY_CODE.test(upper) ? { displayCode: upper } : { tokenHash: hashToken(t) };
  const claim = await Claim.findOne(q).session(session ?? null);
  // A claim from another campaign is indistinguishable from an unknown one.
  if (!claim || String(claim.campaignId) !== String(campaignId)) return null;
  return claim;
}

/**
 * Atomically move a claim to "claimed" and move one unit of stock reserved -> fulfilled.
 * Exactly one caller wins; every other caller sees "already_claimed". Replays are safe.
 */
export async function redeemClaim(input: RedeemInput): Promise<RedeemResult> {
  const now = input.now ?? new Date();
  const session = await mongoose.startSession();
  try {
    let result!: RedeemResult;
    await session.withTransaction(async () => {
      const claim = await findByToken(input.token, input.campaignId, session);
      if (!claim) throw new AppError("INVALID_TOKEN", "That claim code is not valid.", 404);
      if (!STALL_REDEEMABLE.includes(claim.type)) {
        throw new AppError("NOT_CLAIMABLE", "This reward is issued digitally, not at the stall.", 409);
      }
      if (claim.status === "claimed") {
        result = { status: "already_claimed", claimId: String(claim._id) };
        return;
      }
      if (claim.status === "expired" || (claim.expiresAt && claim.expiresAt <= now)) {
        throw new AppError("EXPIRED", "This reward has expired.", 410);
      }

      const won = await Claim.findOneAndUpdate(
        { _id: claim._id, status: "pending" },
        { $set: { status: "claimed", claimedBy: input.staffId, claimedAt: now } },
        { session, returnDocument: "after" },
      );
      if (!won) {
        result = { status: "already_claimed", claimId: String(claim._id) };
        return;
      }
      await Inventory.updateOne(
        { campaignId: claim.campaignId, outcome: claim.type, reserved: { $gt: 0 } },
        { $inc: { reserved: -1, fulfilled: 1 } },
        { session },
      );
      await AuditLog.create(
        [{ actorId: input.staffId, action: "claim.redeem", entity: "claim", entityId: String(claim._id), diff: { type: claim.type } }],
        { session },
      );
      result = { status: "redeemed", claimId: String(claim._id) };
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export type RewardActor =
  | { kind: "participant"; participantId: string }
  | { kind: "staff"; staffId: string; campaignIds: string[] | "all" };

export type RewardDTO = {
  id: string;
  type: string;
  status: string;
  displayCode: string;
  expiresAt: string | null;
  claimedAt: string | null;
  token?: string;
};

/** Owner or authorised staff only. Anyone else gets 404 so ids cannot be probed. */
export async function getReward(rewardId: string, actor: RewardActor): Promise<RewardDTO> {
  const notFound = () => new AppError("NOT_FOUND", "Reward not found.", 404);
  if (!mongoose.isValidObjectId(rewardId)) throw notFound();
  const claim = await Claim.findById(rewardId)
    .select("campaignId participantId type status displayCode expiresAt claimedAt")
    .lean<{
      _id: unknown;
      campaignId: unknown;
      participantId: unknown;
      type: string;
      status: string;
      displayCode: string;
      expiresAt?: Date;
      claimedAt?: Date;
    } | null>();
  if (!claim) throw notFound();

  const isOwner = actor.kind === "participant" && String(claim.participantId) === String(actor.participantId);
  const isStaff =
    actor.kind === "staff" && (actor.campaignIds === "all" || actor.campaignIds.includes(String(claim.campaignId)));
  if (!isOwner && !isStaff) throw notFound();

  return {
    id: String(claim._id),
    type: claim.type,
    status: claim.status === "pending" && claim.expiresAt && new Date(claim.expiresAt) <= new Date() ? "expired" : claim.status,
    displayCode: claim.displayCode,
    expiresAt: claim.expiresAt ? new Date(claim.expiresAt).toISOString() : null,
    claimedAt: claim.claimedAt ? new Date(claim.claimedAt).toISOString() : null,
    ...(isOwner ? { token: claimToken(String(claim._id)) } : {}),
  };
}

export type ClaimInfo = {
  id: string;
  type: string;
  status: string;
  displayCode: string;
  expiresAt: string | null;
  participantName: string;
};

/** Read-only look at a claim so staff can confirm the handover before redeeming. Never changes state. */
export async function lookupClaim(token: string, campaignId: string, now = new Date()): Promise<ClaimInfo> {
  const claim = await findByToken(token, campaignId);
  if (!claim) throw new AppError("INVALID_TOKEN", "That claim code is not valid.", 404);
  const p = await Participant.findById(claim.participantId).select("name");
  const expired = claim.status === "pending" && claim.expiresAt && claim.expiresAt <= now;
  return {
    id: String(claim._id),
    type: claim.type,
    status: expired ? "expired" : claim.status,
    displayCode: claim.displayCode,
    expiresAt: claim.expiresAt ? claim.expiresAt.toISOString() : null,
    participantName: p?.name ?? "",
  };
}
