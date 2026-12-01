import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";

const schema = new Schema(
  {
    actorId: ObjectId,
    actorLabel: String,
    action: { type: String, required: true },
    entity: String,
    entityId: String,
    diff: Schema.Types.Mixed,
    requestId: String,
  },
  timestamps,
);
schema.index({ createdAt: -1 });
export const AuditLog = define("AuditLog", schema);
