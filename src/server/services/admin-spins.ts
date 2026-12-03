import mongoose from "mongoose";
import { ActivityLog } from "@/server/models";

/** Per-activity counts. A click is never shown as a verified follow/install/rating. */
export async function getActivitySummary(campaignId: string) {
  const groups = await ActivityLog.aggregate([
    { $match: { campaignId: new mongoose.Types.ObjectId(campaignId) } },
    { $group: { _id: { key: "$activityKey", status: "$status" }, n: { $sum: 1 } } },
  ]);
  const get = (key: string, status: string) => groups.find((g) => g._id.key === key && g._id.status === status)?.n ?? 0;
  return ["instagram", "facebook", "app", "rating", "checkin"].map((key) => ({
    key,
    clicked: get(key, "clicked"),
    selfReported: get(key, "self_reported"),
    verified: get(key, "verified"),
  }));
}
