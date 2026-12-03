/**
 * After a load test: checks that what the database holds is exactly what 1,000 visitors did, and that the admin
 * dashboard's own queries report it. Localhost throwaway database only.
 */
import mongoose from "mongoose";

async function main() {
  const uri = process.argv[2];
  if (!uri || !/^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/.test(uri)) throw new Error("Pass the localhost load-test URI.");
  process.loadEnvFile(".env.local");
  process.env.MONGODB_URI = uri;
  await mongoose.connect(uri);
  const db = mongoose.connection.db!;
  const count = (c: string, q = {}) => db.collection(c).countDocuments(q);
  const ok = (label: string, got: unknown, want: unknown) => console.log(`${got === want ? "PASS" : "FAIL"}  ${label}: ${got}${got === want ? "" : `  (expected ${want})`}`);

  const people = await count("participants");
  console.log("--- database ---");
  ok("participants registered", people, 1000);
  ok("distinct login accounts (visitor_user)", await count("visitor_user"), 1000);
  ok("participants linked to an account", await count("participants", { authUserId: { $exists: true } }), 1000);
  ok("participants checked in", await count("participants", { eligibleAt: { $exists: true } }), 1000);
  ok("activity records (4 each)", await count("activitylogs", { activityKey: { $in: ["instagram", "facebook", "app", "rating"] } }), 4000);
  ok("participants with all 4 activities", (await db.collection("activitylogs").aggregate([{ $match: { activityKey: { $in: ["instagram", "facebook", "app", "rating"] } } }, { $group: { _id: "$participantId", n: { $addToSet: "$activityKey" } } }, { $match: { $expr: { $eq: [{ $size: "$n" }, 4] } } }, { $count: "c" }]).toArray())[0]?.c, 1000);
  ok("spins", await count("spins"), 1000);
  ok("people with exactly one first spin", (await db.collection("spins").aggregate([{ $group: { _id: "$participantId", n: { $sum: 1 } } }, { $match: { n: 1 } }, { $count: "c" }]).toArray())[0]?.c, 1000);
  const dupSlots = await db.collection("spins").aggregate([{ $group: { _id: { b: "$batchId", s: "$slot" }, n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }, { $count: "c" }]).toArray();
  ok("slots handed out twice", dupSlots[0]?.c ?? 0, 0);
  const non = await count("spins", { outcome: { $ne: "RETRY" } });
  ok("claims = every spin that won something", await count("claims"), non);
  const byOutcome = Object.fromEntries((await db.collection("spins").aggregate([{ $group: { _id: "$outcome", n: { $sum: 1 } } }]).toArray()).map((r) => [r._id, r.n]));
  console.log("      outcomes:", JSON.stringify(byOutcome));
  ok("coupons = COUPON wins", await count("coupons"), byOutcome.COUPON ?? 0);
  ok("outbox events = COUPON + MILES wins", await count("outboxes"), (byOutcome.COUPON ?? 0) + (byOutcome.MILES ?? 0));
  const inv = await db.collection("inventories").find({}).toArray();
  for (const i of inv) ok(`${i.sku} stock reserved matches wins`, i.reserved, byOutcome[i.outcome] ?? 0);
  ok("registrations that left an orphan (spin without participant)", (await db.collection("spins").aggregate([{ $lookup: { from: "participants", localField: "participantId", foreignField: "_id", as: "p" } }, { $match: { p: { $size: 0 } } }, { $count: "c" }]).toArray())[0]?.c ?? 0, 0);

  console.log("--- admin dashboard queries ---");
  const { Campaign } = await import("../../src/server/models");
  const campaignId = String((await Campaign.findOne({}))!._id);
  const { participantTotals, listParticipants } = await import("../../src/server/services/admin-participants");
  const totals = await participantTotals(campaignId);
  ok("Participants page card: Registered", totals.registered, 1000);
  ok("Participants page card: Checked in", totals.checkedIn, 1000);
  ok("Participants page card: Spun the wheel", totals.spun, 1000);
  const t0 = performance.now();
  const page = await listParticipants({ campaignId, page: 1, pageSize: 25 });
  console.log(`      first page of the table: ${page.items.length} rows of ${page.total}, ${(performance.now() - t0).toFixed(0)} ms`);
  ok("table total", page.total, 1000);
  const row = page.items[0];
  console.log("      sample row:", JSON.stringify({ name: row.name, contact: row.maskedContact, activitiesDone: row.activitiesDone, eligible: row.eligible, outcome: row.outcome, claim: row.claim?.status }));
  ok("every row on page 1 shows 4 of 4 activities", page.items.every((r) => r.activitiesDone === 4 && r.eligible && r.outcome), true);
  const won = await listParticipants({ campaignId, outcome: "LUCKY", page: 1, pageSize: 25 });
  ok("filter 'Prize won = Lucky Draw' total", won.total, byOutcome.LUCKY ?? 0);
  const claimed = await listParticipants({ campaignId, claim: "pending", page: 1, pageSize: 25 });
  ok("filter 'Claim pending' total", claimed.total, non);
  const { getOverview } = await import("../../src/server/services/metrics");
  const t1 = performance.now();
  const ov = await getOverview({ campaignId });
  console.log(`      overview computed in ${(performance.now() - t1).toFixed(0)} ms`);
  ok("Overview: registrations", ov.registrations, 1000);
  ok("Overview: first spins", ov.firstSpins, 1000);
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
