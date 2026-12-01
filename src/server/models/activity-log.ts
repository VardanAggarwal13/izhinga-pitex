import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";

const schema = new Schema(
  {
    campaignId: { type: ObjectId, required: true },
    participantId: { type: ObjectId, required: true, index: true },
    activityKey: { type: String, enum: ["instagram", "facebook", "app", "rating", "checkin"], required: true },
    status: { type: String, enum: ["clicked", "self_reported", "verified"], required: true },
    evidence: Schema.Types.Mixed,
    actor: String,
  },
  timestamps,
);
export const ActivityLog = define("ActivityLog", schema);
