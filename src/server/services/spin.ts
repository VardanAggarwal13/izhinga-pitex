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
/** Thrown inside a transaction when a compare-and-set lost a race; the whole transaction is retried. */
class RetryTx extends Error {}

const MAX_TX_ATTEMPTS = 8;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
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
 * Assign the first (or bonus) spin outcome. The server alone decides the result; it is committed in a
 * single transaction together with the claim, stock reservation and outbox event (Spec §5).
 */
export async function performSpin(input: SpinInput): Promise<SpinResult> {
  const { participantId, campaignId, attempt } = input;
  if (!mongoose.isValidObjectId(participantId) || !mongoose.isValidObjectId(campaignId)) {
    throw new AppError("NOT_FOUND", "Not found.", 404);
  }

  const already = await existingResult(campaignId, participantId, attempt);
  if (already) return already;

  for (let n = 1; ; n++) {
    try {
      return await runTransaction(input);
    } catch (e) {
      if (e instanceof OutOfStock) {
        await pauseForStock(campaignId, e.outcome);
        throw new AppError("OUT_OF_STOCK", "Rewards are temporarily unavailable. Please see the stall team.", 409);
      }
      if (e instanceof RetryTx || isDuplicateKey(e)) {
        // A concurrent request may have committed this participant's spin: return it instead of failing.
        const done = await existingResult(campaignId, participantId, attempt);
        if (done) return done;
        if (n >= MAX_TX_ATTEMPTS) throw new AppError("UNAVAILABLE", "Please try again.", 503);
        await sleep(Math.min(25 * 2 ** n, 400) * (0.5 + Math.random()));
        continue;
      }
      throw e;
    }
  }
}

async function runTransaction(input: SpinInput): Promise<SpinResult> {
  const session = await mongoose.startSession();
  try {
    let result!: SpinResult;
    await session.withTransaction(async () => {
      result = await spinBody(input, session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

async function spinBody(input: SpinInput, session: mongoose.ClientSession): Promise<SpinResult> {
  const { participantId, campaignId, attempt, idempotencyKey } = input;
  const now = input.now ?? new Date();

  // Re-read authoritative state inside the transaction. One step at a time: MongoDB does not support running
  // several operations at once on a single transaction session, and doing so fails intermittently.
  const campaign = await Campaign.findById(campaignId).session(session);
  const existing = await existingResult(campaignId, participantId, attempt, session);
  const participant = await Participant.findOne({ _id: participantId, campaignId }).session(session);
  if (!campaign) throw new AppError("NOT_FOUND", "Campaign not found.", 404);
  if (existing) return existing;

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

  // Find the current batch, or create the next one using a compare-and-set on the campaign pointer.
  const configVersion: number = campaign.configVersion;
  const seq: number = campaign.currentBatchSequence ?? 0;
  let batch =
    seq > 0
      ? await RewardBatch.findOne({ campaignId, configVersion, sequence: seq }).select("+outcomes").session(session)
      : null;

  if (!batch || batch.cursor >= BATCH_SIZE) {
    // The batch composition comes from the active reward configuration (default: spec §5 composition).
    const cfg = await RewardConfig.findOne({ campaignId, version: configVersion }).session(session);
    const composition = cfg ? compositionFromWeights(Object.fromEntries(cfg.weights as Map<string, number>)) : null;
    const advanced = await Campaign.findOneAndUpdate(
      { _id: campaign._id, currentBatchSequence: seq },
      { $set: { currentBatchSequence: seq + 1 } },
      { session, returnDocument: "after" },
    );
    if (!advanced) throw new RetryTx();
    const [created] = await RewardBatch.create(
      [{ campaignId, configVersion, sequence: seq + 1, outcomes: input.generateBatch ? input.generateBatch() : generateBatch(undefined, composition ?? undefined), cursor: 0 }],
      { session },
    );
    batch = await RewardBatch.findById(created._id).select("+outcomes").session(session);
  }

  // Atomically advance the cursor; a lost race retries the whole transaction.
  const slot: number = batch!.cursor;
  const advancedBatch = await RewardBatch.findOneAndUpdate(
    { _id: batch!._id, cursor: slot },
    { $inc: { cursor: 1 } },
    { session },
  );
  if (!advancedBatch) throw new RetryTx();
  const outcome: Outcome = batch!.outcomes[slot];

  // Reserve physical stock; failing here aborts the transaction so the slot is not consumed.
  if (outcome === "GIFT" || outcome === "LUCKY") {
    const stock = await Inventory.findOneAndUpdate(
      { campaignId, outcome, available: { $gt: 0 } },
      { $inc: { available: -1, reserved: 1 } },
      { session },
    );
    if (!stock) throw new OutOfStock(outcome);
  }

  const [spin] = await Spin.create(
    [{ campaignId, participantId, attempt, outcome, batchId: batch!._id, slot, configVersion, idempotencyKey }],
    { session },
  );

  let claimId: string | null = null;
  // Run in order, one at a time, inside the transaction (see the note above).
  const followups: (() => PromiseLike<unknown>)[] = [
    // The first spin locks the reward configuration version.
    () =>
      RewardConfig.updateOne(
        { campaignId, version: configVersion, lockedAt: { $exists: false } },
        { $set: { lockedAt: now } },
        { session },
      ),
  ];
  if (outcome !== "RETRY") {
    const _id = new mongoose.Types.ObjectId();
    const newClaimId = String(_id);
    claimId = newClaimId;
    followups.push(() =>
      Claim.create(
        [
          {
            _id,
            campaignId,
            participantId,
            spinId: spin._id,
            tokenHash: hashToken(claimToken(newClaimId)),
            displayCode: newDisplayCode(),
            type: outcome,
            status: "pending",
            expiresAt: new Date(now.getTime() + (campaign.claimExpiryDays ?? 7) * 86_400_000),
          },
        ],
        { session },
      ),
    );
    if (outcome === "COUPON") {
      followups.push(
        () => Coupon.create([{ campaignId, claimId: _id, status: "pending", amountPaise: 30000 }], { session }),
        () => Outbox.create([{ eventId: `claim:${newClaimId}`, campaignId, type: "COUPON_ISSUE", payload: { claimId: newClaimId } }], { session }),
      );
    } else if (outcome === "MILES") {
      followups.push(() =>
        Outbox.create([{ eventId: `claim:${newClaimId}`, campaignId, type: "MILES_CREDIT", payload: { claimId: newClaimId } }], { session }),
      );
    }
  }
  for (const run of followups) await run();

  return { spinId: String(spin._id), outcome, claimId, replay: false };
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
