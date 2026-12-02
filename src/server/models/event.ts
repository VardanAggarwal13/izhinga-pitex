import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";

const schema = new Schema(
  {
    campaignId: { type: ObjectId, required: true },
    anonymousSession: { type: String, required: true },
    participantId: ObjectId,
    type: { type: String, required: true },
    source: { type: String, default: "other" },
  },
  timestamps,
);
schema.index({ campaignId: 1, createdAt: 1 });
schema.index({ campaignId: 1, type: 1, createdAt: 1 });
schema.index({ campaignId: 1, anonymousSession: 1, createdAt: -1 });
export const EventLog = define("EventLog", schema);
