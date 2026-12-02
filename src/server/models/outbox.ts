import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";

const schema = new Schema(
  {
    eventId: { type: String, required: true, unique: true },
    campaignId: ObjectId,
    type: { type: String, required: true },
    payload: Schema.Types.Mixed,
    status: { type: String, enum: ["pending", "processing", "done", "failed"], default: "pending", index: true },
    lockedAt: Date,
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: () => new Date() },
    externalRef: String,
    lastError: String,
  },
  timestamps,
);
schema.index({ campaignId: 1, type: 1, status: 1 });
export const Outbox = define("Outbox", schema);
