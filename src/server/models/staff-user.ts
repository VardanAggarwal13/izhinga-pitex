import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";

const schema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: String,
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["admin", "staff"], required: true },
    active: { type: Boolean, default: true },
    campaignScopes: { type: [ObjectId], default: [] },
    mfaSecret: String,
    mfaEnabled: { type: Boolean, default: false },
    failedLogins: { type: Number, default: 0 },
    lockedUntil: Date,
  },
  timestamps,
);
export const StaffUser = define("StaffUser", schema);
