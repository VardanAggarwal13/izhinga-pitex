/**
 * Local development database: an in-memory MongoDB replica set (transactions work) with demo data.
 * Run: npm run dev:db   then start the app with MONGODB_URI printed below (see README).
 * Data is lost when this process stops. Never use for real participants.
 */
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Campaign, Inventory, RewardConfig, syncAllIndexes } from "../src/server/models";
import { createStaffUser } from "../src/server/services/auth/staff";

const PORT = Number(process.env.DEV_DB_PORT ?? 27111);

async function main() {
  const repl = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: "wiredTiger" },
    instanceOpts: [{ port: PORT, launchTimeout: 60000 }],
  });
  const uri = repl.getUri("pitex_dev");
  await mongoose.connect(uri);
  await syncAllIndexes();

  const c = await Campaign.create({
    slug: "pitex",
    title: "iZhinga PITEX Amritsar",
    status: "live",
    eligibilityMode: "free_checkin",
    termsVersion: "dev-v1",
    supportContact: "Ask any iZhinga team member at the stall",
    links: { instagram: "https://www.instagram.com/izhinga_official/", facebook: "https://www.facebook.com/izhinga/", app: "https://play.google.com/store/apps/details?id=com.izhinga.travel&hl=en_IN", rating: "https://play.google.com/store/apps/details?id=com.izhinga.travel&hl=en_IN" },
  });
  await RewardConfig.create({
    campaignId: c._id,
    version: 1,
    weights: { MILES: 20, RETRY: 15, GIFT: 30, COUPON: 30, LUCKY: 5 },
    prizeTerms: { GIFT: "Demo gift terms. Collect at the stall.", COUPON: "Demo coupon terms." },
  });
  await Inventory.create({ campaignId: c._id, sku: "GIFT-1", outcome: "GIFT", label: "iZhinga gift", available: 500 });
  await Inventory.create({ campaignId: c._id, sku: "LUCKY-1", outcome: "LUCKY", label: "Lucky prize", available: 50 });
  await createStaffUser({ email: "admin@example.com", password: "dev-password-12345", role: "admin", name: "Dev Admin" });
  await createStaffUser({
    email: "staff@example.com",
    password: "dev-password-12345",
    role: "staff",
    name: "Dev Staff",
    campaignScopes: [String(c._id)],
  });

  console.log(`DEV_DB_READY ${uri}`);
  process.on("SIGINT", async () => {
    await mongoose.disconnect();
    await repl.stop();
    process.exit(0);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
