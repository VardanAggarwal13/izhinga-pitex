import { AppError } from "@/lib/http";
import { Campaign, RewardConfig } from "@/server/models";
import { compositionFromWeights } from "@/server/services/allocation/batch";
import { audit, type AuditActor } from "./audit";
import { invalidateCampaignCache } from "./campaign";

/**
 * Create the next reward-config version. Weights must be whole multiples of 5 summing to 100
 * (a batch is 20 spins). The team can change them at any time, including during the event: the new version applies to
 * every spin from then on, each version has its own slot counter and batches, and people who already spun keep their result.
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

  const latest = await RewardConfig.findOne({ campaignId }).sort({ version: -1 });
  const version = (latest?.version ?? 0) + 1;
  const cleanTerms = Object.fromEntries(Object.entries(prizeTerms).map(([k, v]) => [k, String(v).slice(0, 1000)]));
  await RewardConfig.create({ campaignId, version, weights, prizeTerms: cleanTerms });
  await Campaign.updateOne({ _id: campaignId }, { $set: { configVersion: version } });
  invalidateCampaignCache(campaign.slug);
  await audit({ actor, action: "reward_config.create", entity: "campaign", entityId: campaignId, diff: { version, weights } });
  return { version };
}
