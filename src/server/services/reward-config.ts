import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import { Campaign, RewardConfig, Spin } from "@/server/models";
import { compositionFromWeights } from "@/server/services/allocation/batch";
import { audit, type AuditActor } from "./audit";
import { invalidateCampaignCache } from "./campaign";

/**
 * Create the next reward-config version. Weights must be whole multiples of 5 summing to 100
 * (a batch is 20 spins). Once the first spin has happened the configuration is locked (Spec §5).
 */
export async function createRewardConfig(
  campaignId: string,
  weights: Record<string, number>,
  prizeTerms: Record<string, string>,
  actor: AuditActor,
): Promise<{ version: number }> {
  if (!compositionFromWeights(weights)) {
    throw new AppError(
      "INVALID_WEIGHTS",
      "Weights must cover all five rewards, be multiples of 5, and add up to exactly 100.",
      400,
    );
  }
  const campaign = await Campaign.findById(campaignId);
  if (!campaign) throw new AppError("NOT_FOUND", "Campaign not found.", 404);
  if (await Spin.exists({ campaignId: new mongoose.Types.ObjectId(campaignId) })) {
    throw new AppError("CONFIG_LOCKED", "Rewards are locked because spins have already happened. Create a new campaign for new rules.", 409);
  }

  const latest = await RewardConfig.findOne({ campaignId }).sort({ version: -1 });
  const version = (latest?.version ?? 0) + 1;
  const cleanTerms = Object.fromEntries(Object.entries(prizeTerms).map(([k, v]) => [k, String(v).slice(0, 1000)]));
  await RewardConfig.create({ campaignId, version, weights, prizeTerms: cleanTerms });
  await Campaign.updateOne({ _id: campaignId }, { $set: { configVersion: version } });
  invalidateCampaignCache(campaign.slug);
  await audit({ actor, action: "reward_config.create", entity: "campaign", entityId: campaignId, diff: { version, weights } });
  return { version };
}
