import { Schema } from "mongoose";
import { define, ObjectId, timestamps } from "./helpers";

const schema = new Schema(
  {
    campaignId: { type: ObjectId, required: true, index: true },
    /** How this person signed in. Exactly one of the phone or email identities is set. */
    authMethod: { type: String, enum: ["phone", "email", "google"], default: "phone" },
    phoneHash: String,
    encryptedPhone: String,
    /** Email identity (used for both email sign-up and Google, so the same inbox is the same person). */
    emailHash: String,
    encryptedEmail: String,
    name: { type: String, required: true },
    consent: {
      termsVersion: String,
      termsAcceptedAt: Date,
      marketing: { type: Boolean, default: false },
      marketingAt: Date,
    },
    source: String,
    /** Random id from this browser's long-lived cookie: one entry per phone (see auth/device.ts). */
    deviceId: { type: String, index: true },
    /** The better-auth visitor user this participant signs in as. */
    authUserId: { type: String, index: true },
    /** Legacy: bcrypt hash from before better-auth. Migrated to better-auth the next time they sign in. */
    passwordHash: String,
    failedLogins: { type: Number, default: 0 },
    lockedUntil: Date,
    /** When they signed up. */
    registeredAt: Date,
    /** True only when a trusted provider proved the identity (Google sign-in). Email and mobile sign-ups are not verified. */
    identityVerified: { type: Boolean, default: false },
    eligibleAt: Date,
    staffId: ObjectId,
    deletionRequestedAt: Date,
  },
  timestamps,
);
// One participant per identity per campaign. Partial indexes: a person has a phone OR an email.
schema.index({ campaignId: 1, phoneHash: 1 }, { unique: true, partialFilterExpression: { phoneHash: { $type: "string" } } });
schema.index({ campaignId: 1, emailHash: 1 }, { unique: true, partialFilterExpression: { emailHash: { $type: "string" } } });
schema.index({ campaignId: 1, createdAt: -1, _id: -1 });
schema.index({ campaignId: 1, eligibleAt: 1 });
schema.index({ campaignId: 1, registeredAt: 1 });
schema.index({ campaignId: 1, source: 1 });
schema.index({ campaignId: 1, staffId: 1 });
export const Participant = define("Participant", schema);
