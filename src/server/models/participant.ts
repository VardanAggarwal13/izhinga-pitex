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
    /** bcrypt hash of the password chosen at sign-up (none for Google sign-ins). */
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
export const Participant = define("Participant", schema);
