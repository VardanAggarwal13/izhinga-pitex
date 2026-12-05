import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";

/** One person following the iZhinga app link (/go/app) on their way to Google Play. */
const schema = new Schema(
  {
    campaignId: { type: ObjectId, required: true },
    /** Which copy of the link was used (for example a team member's name): /go/app?s=ravi */
    source: { type: String, default: "direct" },
    /** Anonymous cookie, so the same phone opening the link twice counts once as a unique visitor. */
    visitor: { type: String, required: true },
    device: { type: String, enum: ["android", "ios", "desktop"], default: "desktop" },
  },
  timestamps,
);
schema.index({ campaignId: 1, createdAt: -1 });
schema.index({ campaignId: 1, source: 1, createdAt: -1 });
export const AppClick = define("AppClick", schema);
