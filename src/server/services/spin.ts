import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import { claimToken, hashToken, newDisplayCode } from "@/lib/crypto/tokens";
import {
  AuditLog,
  Campaign,
  Claim,
  Coupon,
  Inventory,
  Outbox,
  Participant,
  RewardBatch,
  RewardConfig,
  Spin,
  type Outcome,
} from "@/server/models";
import { BATCH_SIZE, compositionFromWeights, generateBatch } from "@/server/services/allocation/batch";

export type SpinInput = {
  participantId: string;
  campaignId: string;
  attempt: 1 | 2;
  idempotencyKey: string;
  /** Test hooks. Never set by routes. */
  now?: Date;
  generateBatch?: () => Outcome[];
};

export type SpinResult = { spinId: string; outcome: Outcome; claimId: string | null; replay: boolean };

class OutOfStock extends Error {
  constructor(public outcome: Outcome) {
    super("out of stock");
  }
}
const isDuplicateKey = (e: unknown) =>
  (e as { code?: number })?.code === 11000 || (e as { errorResponse?: { code?: number } })?.errorResponse?.code === 11000;

async function existingResult(
  campaignId: string,
  participantId: string,
  attempt: number,
  session?: mongoose.ClientSession,
): Promise<SpinResult | null> {
  const spin = await Spin.findOne({ campaignId, participantId, attempt }).session(session ?? null);
  if (!spin) return null;
  const claim = await Claim.findOne({ spinId: spin._id }).session(session ?? null);
  return { spinId: String(spin._id), outcome: spin.outcome, claimId: claim ? String(claim._id) : null, replay: true };
}

/**
 * Assign the first (or bonus) spin outcome. The server alone decides the result (Spec §5). The slot in the batch and the
 * prize stock are taken with single atomic updates, so many visitors can spin at the same moment without queuing behind
 * each other; the spin, claim and outbox event are then written together in one transaction.
 */
export async function performSpin(input: SpinInput): Promise<SpinResult> {
  const { participantId, campaignId, attempt } = input;
  if (!mongoose.isValidObjectId(participantId) || !mongoose.isValidObjectId(campaignId)) {
    throw new AppError("NOT_FOUND", "Not found.", 404);
  }

  const already = await existingResult(campaignId, participantId, attempt);
  if (already) return already;

  try {
    return await spinOnce(input);
  } catch (e) {
    if (e instanceof OutOfStock) {
      await pauseForStock(campaignId, e.outcome);
      throw new AppError("OUT_OF_STOCK", "Rewards are temporarily unavailable. Please see the stall team.", 409);
    }
    if (isDuplicateKey(e)) {
      // The same participant's spin was committed by a parallel request (a double tap): return it instead of failing.
      const done = await existingResult(campaignId, participantId, attempt);
      if (done) return done;
    }
    throw e;
  }
}

type BatchDoc = { _id: unknown; cursor: number; outcomes: Outcome[] };

/** The shuffled batch with this sequence number, created on first use. The unique index lets exactly one request create it. */
async function getBatch(campaignId: unknown, configVersion: number, sequence: number, input: SpinInput): Promise<BatchDoc> {
  const find = () => RewardBatch.findOne({ campaignId, configVersion, sequence }).select("+outcomes").lean<BatchDoc | null>();
  const found = await find();
  if (found) return found;
  // The batch composition comes from the active reward configuration.
  const cfg = await RewardConfig.findOne({ campaignId, version: configVersion });
  const composition = cfg ? compositionFromWeights(Object.fromEntries(cfg.weights as Map<string, number>)) : null;
  try {
    await RewardBatch.create({
      campaignId,
      configVersion,
      sequence,
      outcomes: input.generateBatch ? input.generateBatch() : generateBatch(undefined, composition ?? undefined),
      cursor: 0,
    });
  } catch (e) {
    if (!isDuplicateKey(e)) throw e; // another request created it a moment ago
  }
  const created = await find();
  if (!created) throw new AppError("UNAVAILABLE", "Please try again.", 503);
  return created;
}

/**
 * Take the next place in line. One atomic counter per reward-rules version hands out place numbers 0, 1, 2, ...: it
 * cannot fail or conflict, so any number of visitors can spin at the same moment and each gets a distinct place on the
 * first try, with no waiting or retrying. Place n is slot (n mod 20) of batch (n div 20 + 1), and each batch is a
 * shuffled set of exactly 20 outcomes, so every 20 consecutive spins match the reward percentages exactly.
 */
async function takeSlot(campaign: { _id: unknown; configVersion: number }, input: SpinInput) {
  const campaignId = campaign._id;
  const configVersion = campaign.configVersion;
  const key = `v${configVersion}`;
  const field = `slotCounter.${key}`;
  // The raw collection is used on purpose: $inc on a dotted path, returning the value from before the increment.
  const before = (await Campaign.collection.findOneAndUpdate(
    { _id: campaignId } as never,
    { $inc: { [field]: 1 } },
    { returnDocument: "before", projection: { slotCounter: 1 } },
  )) as { slotCounter?: Record<string, number> } | null;
  const place = Number(before?.slotCounter?.[key] ?? 0);
  const batch = await getBatch(campaignId, configVersion, Math.floor(place / BATCH_SIZE) + 1, input);
  const slot = place % BATCH_SIZE;
  // Hand the place back if this visitor's spin fails, but only if nobody has taken the next one yet.
  const giveBack = () => Campaign.collection.updateOne({ _id: campaignId, [field]: place + 1 } as never, { $inc: { [field]: -1 } }).catch(() => undefined);
  return { batch, slot, configVersion, giveBack };
}

async function spinOnce(input: SpinInput): Promise<SpinResult> {
  const { participantId, campaignId, attempt, idempotencyKey } = input;
  const now = input.now ?? new Date();

  const [campaign, participant] = await Promise.all([
    Campaign.findById(campaignId),
    Participant.findOne({ _id: participantId, campaignId }).select("eligibleAt").lean<{ eligibleAt?: Date } | null>(),
  ]);
  if (!campaign) throw new AppError("NOT_FOUND", "Campaign not found.", 404);

  const outsideWindow = (campaign.startAt && now < campaign.startAt) || (campaign.endAt && now > campaign.endAt);
  if (campaign.status !== "live" || outsideWindow) {
    throw new AppError("CAMPAIGN_NOT_LIVE", "This campaign is not running right now.", 409);
  }
  if (!participant) throw new AppError("NOT_FOUND", "Participant not found.", 404);
  if (attempt === 2) {
    // Spec §2: bonus rules are pending business approval; never issue a bonus spin until configured.
    if (!campaign.bonusEnabled) throw new AppError("BONUS_DISABLED", "Bonus spins are not available.", 409);
    throw new AppError("BONUS_NOT_CONFIGURED", "Bonus spin rules are not configured.", 503);
  }
  if (!participant.eligibleAt) {
    throw new AppError("NOT_ELIGIBLE", "Please complete the stall check-in first.", 403);
  }

  // 1. The outcome: this visitor's slot in the shuffled batch (decided by the server alone).
  const { batch, slot, configVersion, giveBack: giveBackSlot } = await takeSlot(campaign, input);
  const outcome: Outcome = batch.outcomes[slot];

  // 2. Physical stock, with one atomic guarded update. Out of stock: pause (never skip or swap the outcome) and give the slot back.
  let reserved = false;
  if (outcome === "GIFT" || outcome === "LUCKY") {
    const stock = await Inventory.findOneAndUpdate({ campaignId, outcome, available: { $gt: 0 } }, { $inc: { available: -1, reserved: 1 } });
    if (!stock) {
      await giveBackSlot();
      throw new OutOfStock(outcome);
    }
    reserved = true;
  }

  // 3. Only this visitor's own records go in the transaction (spin, claim, coupon, outbox event), so parallel spins
  // never touch the same documents. If it fails, the stock and the slot are handed back.
  try {
    const result = await writeSpinRecords({ campaign, participantId, campaignId, attempt, idempotencyKey, outcome, batchId: batch._id, slot, configVersion, now });
    // The first spin locks the reward rules version (idempotent, outside the transaction so it never conflicts).
    void RewardConfig.updateOne({ campaignId, version: configVersion, lockedAt: { $exists: false } }, { $set: { lockedAt: now } }).catch(() => undefined);
    return result;
  } catch (e) {
    if (reserved) await Inventory.updateOne({ campaignId, outcome }, { $inc: { available: 1, reserved: -1 } }).catch(() => undefined);
    await giveBackSlot();
    throw e;
  }
}

async function writeSpinRecords(a: {
  campaign: { claimExpiryDays?: number };
  participantId: string;
  campaignId: string;
  attempt: number;
  idempotencyKey: string;
  outcome: Outcome;
  batchId: unknown;
  slot: number;
  configVersion: number;
  now: Date;
}): Promise<SpinResult> {
  const { participantId, campaignId, attempt, idempotencyKey, outcome, batchId, slot, configVersion, now } = a;
  const session = await mongoose.startSession();
  try {
    let result!: SpinResult;
    await session.withTransaction(async () => {
      // One step at a time: MongoDB does not support running several operations at once on a single transaction session.
      const [spin] = await Spin.create([{ campaignId, participantId, attempt, outcome, batchId, slot, configVersion, idempotencyKey }], { session });
      let claimId: string | null = null;
      if (outcome !== "RETRY") {
        const _id = new mongoose.Types.ObjectId();
        claimId = String(_id);
        await Claim.create(
          [
            {
              _id,
              campaignId,
              participantId,
              spinId: spin._id,
              tokenHash: hashToken(claimToken(claimId)),
              displayCode: newDisplayCode(),
              type: outcome,
              status: "pending",
              expiresAt: new Date(now.getTime() + (a.campaign.claimExpiryDays ?? 7) * 86_400_000),
            },
          ],
          { session },
        );
        if (outcome === "COUPON") {
          await Coupon.create([{ campaignId, claimId: _id, status: "pending", amountPaise: 30000 }], { session });
          await Outbox.create([{ eventId: `claim:${claimId}`, campaignId, type: "COUPON_ISSUE", payload: { claimId } }], { session });
        } else if (outcome === "MILES") {
          await Outbox.create([{ eventId: `claim:${claimId}`, campaignId, type: "MILES_CREDIT", payload: { claimId } }], { session });
        }
      }
      result = { spinId: String(spin._id), outcome, claimId, replay: false };
    });
    return result;
  } finally {
    await session.endSession();
  }
}

/** Stock exhausted: pause (never skip or swap the outcome) and leave an audit trail. */
async function pauseForStock(campaignId: string, outcome: Outcome): Promise<void> {
  const paused = await Campaign.updateOne(
    { _id: campaignId, status: "live" },
    { $set: { status: "paused", pauseReason: `OUT_OF_STOCK:${outcome}` } },
  );
  if (paused.modifiedCount > 0) {
    await AuditLog.create({
      actorLabel: "system",
      action: "campaign.auto_paused",
      entity: "campaign",
      entityId: campaignId,
      diff: { reason: `OUT_OF_STOCK:${outcome}` },
    });
  }
}
