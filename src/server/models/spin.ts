import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";
import { OUTCOMES } from "./outcomes";

const schema = new Schema(
  {
    campaignId: { type: ObjectId, required: true },
    participantId: { type: ObjectId, required: true },
    attempt: { type: Number, required: true, enum: [1, 2] },
    outcome: { type: String, enum: OUTCOMES, required: true },
    batchId: { type: ObjectId, required: true },
    slot: { type: Number, required: true },
    configVersion: Number,
    idempotencyKey: String,
  },
  timestamps,
);
schema.index({ campaignId: 1, participantId: 1, attempt: 1 }, { unique: true });
schema.index({ batchId: 1, slot: 1 }, { unique: true });
schema.index({ campaignId: 1, createdAt: -1, _id: -1 });
schema.index({ participantId: 1, attempt: 1 });
export const Spin = define("Spin", schema);
