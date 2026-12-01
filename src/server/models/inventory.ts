import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";

const schema = new Schema(
  {
    campaignId: { type: ObjectId, required: true },
    sku: { type: String, required: true },
    outcome: { type: String, enum: ["GIFT", "LUCKY"], required: true },
    label: String,
    available: { type: Number, default: 0, min: 0 },
    reserved: { type: Number, default: 0, min: 0 },
    fulfilled: { type: Number, default: 0, min: 0 },
  },
  timestamps,
);
schema.index({ campaignId: 1, sku: 1 }, { unique: true });
export const Inventory = define("Inventory", schema);
