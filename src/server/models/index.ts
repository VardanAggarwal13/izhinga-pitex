import mongoose from "mongoose";

export * from "./outcomes";
export { Campaign } from "./campaign";
export { Participant } from "./participant";
export { EventLog } from "./event";
export { ActivityLog } from "./activity-log";
export { RewardConfig } from "./reward-config";
export { RewardBatch } from "./reward-batch";
export { Spin } from "./spin";
export { Claim } from "./claim";
export { Coupon } from "./coupon";
export { StaffUser } from "./staff-user";
export { AuditLog } from "./audit-log";
export { Outbox } from "./outbox";
export { AppClick } from "./app-click";

/** Build all indexes (used by tests and the setup script). */
export async function syncAllIndexes(): Promise<void> {
  for (const m of Object.values(mongoose.models)) await m.syncIndexes();
}
