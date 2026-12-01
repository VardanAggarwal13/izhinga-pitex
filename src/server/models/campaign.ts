import { Schema } from "mongoose";
import { define, timestamps } from "./helpers";
import { CAMPAIGN_STATUSES } from "./outcomes";

const schema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true },
    timezone: { type: String, default: "Asia/Kolkata" },
    startAt: Date,
    endAt: Date,
    status: { type: String, enum: CAMPAIGN_STATUSES, default: "draft", index: true },
    configVersion: { type: Number, default: 1 },
    eligibilityMode: { type: String, enum: ["staff_checkin", "free_checkin"], default: "staff_checkin" },
    links: {
      instagram: String,
      facebook: String,
      app: String,
      rating: String,
    },
    termsVersion: String,
    termsUrl: String,
    privacyUrl: String,
    supportContact: String,
    sources: { type: [String], default: ["stall-a", "stall-b", "poster", "other"] },
    bonusEnabled: { type: Boolean, default: false },
    claimExpiryDays: { type: Number, default: 7 },
    currentBatchSequence: { type: Number, default: 0 },
    pauseReason: String,
  },
  timestamps,
);
export const Campaign = define("Campaign", schema);
