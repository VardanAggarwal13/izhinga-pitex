import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";

const schema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    participantId: { type: ObjectId, required: true },
    campaignId: { type: ObjectId, required: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  timestamps,
);
export const Session = define("Session", schema);
