/**
 * Creates the first admin and a DRAFT campaign (Spec §13: seed draft campaign only).
 * Run: npm run seed:admin   (reads .env.local; needs MONGODB_URI, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD)
 */
import mongoose from "mongoose";
import { connectDb } from "../src/lib/db/connect";
import { Campaign, Inventory, RewardConfig, StaffUser, syncAllIndexes } from "../src/server/models";
import { createStaffUser } from "../src/server/services/auth/staff";

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD");
  await connectDb();
  await syncAllIndexes();

  if (!(await StaffUser.findOne({ email: email.toLowerCase() }))) {
    await createStaffUser({ email, password, role: "admin", name: "Administrator" });
    console.log("Created admin", email);
  } else {
    console.log("Admin already exists", email);
  }

  let campaign = await Campaign.findOne({ slug: "pitex" });
  if (!campaign) {
    campaign = await Campaign.create({ slug: "pitex", title: "iZhinga PITEX Amritsar", status: "draft",
      links: { instagram: "https://www.instagram.com/izhinga_official/", facebook: "https://www.facebook.com/izhinga/", app: "https://play.google.com/store/apps/details?id=com.izhinga.travel&hl=en_IN", rating: "https://play.google.com/store/apps/details?id=com.izhinga.travel&hl=en_IN" },
    });
    await RewardConfig.create({
      campaignId: campaign._id,
      version: 1,
      weights: { MILES: 20, RETRY: 15, GIFT: 30, COUPON: 30, LUCKY: 5 },
      prizeTerms: {},
    });
    await Inventory.create({ campaignId: campaign._id, sku: "GIFT-1", outcome: "GIFT", label: "iZhinga gift (stock pending)", available: 0 });
    await Inventory.create({ campaignId: campaign._id, sku: "LUCKY-1", outcome: "LUCKY", label: "Lucky iZhinger prize (pending)", available: 0 });
    console.log("Created draft campaign 'pitex' (status: draft; go-live gated)");
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
