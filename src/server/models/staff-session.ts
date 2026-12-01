import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";

const schema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    staffId: { type: ObjectId, required: true, index: true },
    mfaVerified: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  timestamps,
);
export const StaffSession = define("StaffSession", schema);
