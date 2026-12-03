/**
 * Add a new reward-rules version with the given weights and make it the active one.
 *   npx tsx scripts/set-weights.ts <env-file> MILES=15 RETRY=15 GIFT=25 COUPON=25 LUCKY=20
 * Spins that already happened keep the version they were made under; only new spins use the new weights.
 * Unlike the dashboard, this works after the first spin (the dashboard locks rules once spins exist).
 */
import mongoose from "mongoose";
import { connectDb } from "../src/lib/db/connect";

async function main() {
  const [envFile, ...pairs] = process.argv.slice(2);
  if (!envFile || pairs.length === 0) throw new Error("Usage: set-weights <env-file> KEY=percent ...");
  process.loadEnvFile(envFile);
  const { Campaign, RewardConfig, AuditLog } = await import("../src/server/models");
  const { compositionFromWeights } = await import("../src/server/services/allocation/batch");
  const weights = Object.fromEntries(pairs.map((p) => [p.split("=")[0], Number(p.split("=")[1])]));
  if (!compositionFromWeights(weights)) throw new Error("Weights must cover MILES, RETRY, GIFT, COUPON, LUCKY, be multiples of 5 and add up to 100.");
  await connectDb();
  const campaign = await Campaign.findOne({ slug: process.env.NEXT_PUBLIC_DEFAULT_CAMPAIGN_SLUG || "pitex" });
  if (!campaign) throw new Error("Campaign not found");
  const latest = await RewardConfig.findOne({ campaignId: campaign._id }).sort({ version: -1 });
  const version = (latest?.version ?? 0) + 1;
  await RewardConfig.create({ campaignId: campaign._id, version, weights, prizeTerms: latest?.prizeTerms ?? {} });
  await Campaign.updateOne({ _id: campaign._id }, { $set: { configVersion: version } });
  await AuditLog.create({ actorLabel: "script:set-weights", action: "reward_config.create", entity: "campaign", entityId: String(campaign._id), diff: { version, weights } });
  console.log(`Reward rules v${version} is now active:`, weights);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
