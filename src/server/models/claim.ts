import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";
import { OUTCOMES } from "./outcomes";

const schema = new Schema(
  {
    campaignId: { type: ObjectId, required: true },
    participantId: { type: ObjectId, required: true, index: true },
    spinId: { type: ObjectId, required: true, unique: true },
    tokenHash: { type: String, required: true, unique: true },
    displayCode: { type: String, required: true, unique: true },
    type: { type: String, enum: OUTCOMES, required: true },
    status: { type: String, enum: ["pending", "claimed", "expired", "failed"], default: "pending", index: true },
    expiresAt: Date,
    claimedBy: ObjectId,
    claimedAt: Date,
  },
  timestamps,
);
schema.index({ campaignId: 1, type: 1, createdAt: -1 });
schema.index({ campaignId: 1, type: 1, status: 1, createdAt: -1 });
export const Claim = define("Claim", schema);
