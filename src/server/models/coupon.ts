import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";

const schema = new Schema(
  {
    campaignId: { type: ObjectId, required: true },
    claimId: { type: ObjectId, required: true, unique: true },
    codeHash: { type: String, unique: true, sparse: true },
    status: { type: String, enum: ["pending", "issued", "redeemed", "failed"], default: "pending" },
    amountPaise: { type: Number, default: 30000 },
    expiresAt: Date,
    externalId: String,
  },
  timestamps,
);
schema.index({ campaignId: 1, status: 1 });
export const Coupon = define("Coupon", schema);
