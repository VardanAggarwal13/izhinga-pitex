import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";

const schema = new Schema(
  {
    campaignId: { type: ObjectId, required: true },
    participantId: { type: ObjectId, required: true, index: true },
    // "facebook" and "rating" are no longer offered; they stay in the list so records saved earlier remain valid.
    activityKey: { type: String, enum: ["instagram", "facebook", "app", "rating", "checkin"], required: true },
    status: { type: String, enum: ["clicked", "self_reported", "verified"], required: true },
    evidence: Schema.Types.Mixed,
    actor: String,
  },
  timestamps,
);
schema.index({ participantId: 1, activityKey: 1, status: 1 });
schema.index({ campaignId: 1, activityKey: 1, status: 1 });
export const ActivityLog = define("ActivityLog", schema);
