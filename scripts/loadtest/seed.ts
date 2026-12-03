/**
 * Seeds a THROWAWAY database for load testing: one live campaign (free check-in), the reward rules.
 *   npx tsx scripts/loadtest/seed.ts mongodb://127.0.0.1:27111/pitex_load?replicaSet=testset
 * Refuses anything that is not localhost, so it can never touch production.
 */
import mongoose from "mongoose";

async function main() {
  const uri = process.argv[2];
  if (!uri || !/^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/.test(uri)) throw new Error("Pass a localhost mongodb:// URI (never a production one).");
  process.loadEnvFile(".env.local");
  process.env.MONGODB_URI = uri;
  await mongoose.connect(uri);
  await mongoose.connection.dropDatabase();
  const { Campaign, RewardConfig, syncAllIndexes } = await import("../../src/server/models");
  await syncAllIndexes();
  const c = await Campaign.create({
    slug: "pitex", title: "Load test campaign", status: "live", eligibilityMode: "free_checkin", termsVersion: "load-v1",
    supportContact: "Load test",
    links: { instagram: "https://example.com/i", facebook: "https://example.com/f", app: "https://example.com/a", rating: "https://example.com/r" },
  });
  await RewardConfig.create({ campaignId: c._id, version: 1, weights: { MILES: 15, RETRY: 15, GIFT: 25, COUPON: 25, LUCKY: 20 }, prizeTerms: { GIFT: "t", COUPON: "t", LUCKY: "t" } });
  console.log("seeded", uri.split("?")[0]);
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
