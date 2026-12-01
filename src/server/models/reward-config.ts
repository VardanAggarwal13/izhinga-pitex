import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";

const schema = new Schema(
  {
    campaignId: { type: ObjectId, required: true },
    version: { type: Number, required: true },
    weights: { type: Map, of: Number, required: true },
    prizeTerms: { type: Map, of: String, default: {} },
    bonusRules: Schema.Types.Mixed,
    lockedAt: Date,
  },
  timestamps,
);
schema.index({ campaignId: 1, version: 1 }, { unique: true });
export const RewardConfig = define("RewardConfig", schema);
