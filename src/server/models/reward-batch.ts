import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";
import { OUTCOMES } from "./outcomes";

const schema = new Schema(
  {
    campaignId: { type: ObjectId, required: true },
    configVersion: { type: Number, required: true },
    sequence: { type: Number, required: true },
    // Server-only. Not selected by default so future outcomes cannot leak through a query.
    outcomes: { type: [{ type: String, enum: OUTCOMES }], required: true, select: false },
    cursor: { type: Number, default: 0 },
  },
  timestamps,
);
schema.index({ campaignId: 1, configVersion: 1, sequence: 1 }, { unique: true });
export const RewardBatch = define("RewardBatch", schema);
