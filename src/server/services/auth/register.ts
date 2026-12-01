import bcrypt from "bcryptjs";
import { AppError } from "@/lib/http";
import { emailHash, encryptText, encryptPhone, phoneHash } from "@/lib/crypto/phone";
import { normalizeEmail } from "@/lib/validation/email";
import { normalizeIndianMobile } from "@/lib/validation/phone";
import { cleanName, contactError, nameError, passwordError } from "@/lib/validation/registration";
import { Campaign, EventLog, Participant } from "@/server/models";
import { createSession } from "./session";

const MAX_FAILED = 5;
const LOCK_MS = 15 * 60 * 1000;
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 4);
const cost = () => (process.env.NODE_ENV === "production" ? 12 : 10);

export type Channel = "email" | "phone";

/** Turn the typed contact into the lookup hash and encrypted copy, or fail with a clear message. */
function identityOf(channel: Channel, contact: string) {
  if (channel === "email") {
    const email = normalizeEmail(contact);
    if (!email) throw new AppError("INVALID_EMAIL", "Enter a valid email address.", 400);
    const hash = emailHash(email);
    return { authMethod: "email" as const, fields: { emailHash: hash, encryptedEmail: encryptText(email) }, filter: { emailHash: hash } };
  }
  const phone = normalizeIndianMobile(contact);
  if (!phone) throw new AppError("INVALID_PHONE", "Enter a valid 10-digit Indian mobile number.", 400);
  const hash = phoneHash(phone);
  return { authMethod: "phone" as const, fields: { phoneHash: hash, encryptedPhone: encryptPhone(phone) }, filter: { phoneHash: hash } };
}

export type RegisterInput = {
  slug: string;
  name: string;
  channel: Channel;
  contact: string;
  password: string;
  termsConsent: true;
  marketingConsent?: boolean;
  /** Anonymous analytics session (cookie), used only to attribute the QR source. */
  anonymousSession?: string;
};

/**
 * Create a participant with a name, an email or mobile number and a password, and sign them in.
 * There is no code sent to the contact, so the contact is not proven to be theirs (`identityVerified` stays
 * false; only Google sign-in sets it). The password is what lets the same person sign back in later; a contact
 * that is already registered is refused, so nobody can take over someone else's entry by typing their details.
 */
export async function registerParticipant(input: RegisterInput, now = new Date()): Promise<{ participantId: string; sessionToken: string }> {
  if (input.termsConsent !== true) throw new AppError("CONSENT_REQUIRED", "Please accept the campaign terms.", 400);
  // The same checks the form runs, repeated here because the browser can be bypassed.
  const badName = nameError(input.name);
  if (badName) throw new AppError("INVALID_NAME", `${badName}.`, 400);
  const name = cleanName(input.name);
  const badContact = contactError(input.channel, input.contact);
  if (badContact) throw new AppError(input.channel === "email" ? "INVALID_EMAIL" : "INVALID_PHONE", `${badContact}.`, 400);
  const badPassword = passwordError(input.password, { name, contact: input.contact });
  if (badPassword) throw new AppError("WEAK_PASSWORD", `${badPassword}.`, 400);
  const identity = identityOf(input.channel, input.contact);

  const campaign = await Campaign.findOne({ slug: String(input.slug).toLowerCase(), status: "live" });
  if (!campaign) throw new AppError("CAMPAIGN_NOT_LIVE", "This campaign isn't open right now.", 409);

  const alreadyMsg = `This ${input.channel === "email" ? "email" : "mobile number"} is already registered. Sign in instead, or ask the iZhinga team at the stall.`;
  if (await Participant.exists({ campaignId: campaign._id, ...identity.filter })) throw new AppError("ALREADY_REGISTERED", alreadyMsg, 409);

  const scan = input.anonymousSession
    ? await EventLog.findOne({ campaignId: campaign._id, anonymousSession: input.anonymousSession }).sort({ createdAt: -1 })
    : null;

  let participant;
  try {
    participant = await Participant.create({
      campaignId: campaign._id,
      name,
      authMethod: identity.authMethod,
      ...identity.fields,
      passwordHash: await bcrypt.hash(input.password, cost()),
      identityVerified: false,
      registeredAt: now,
      ...(scan?.source ? { source: scan.source } : {}),
      consent: {
        termsVersion: campaign.termsVersion,
        termsAcceptedAt: now,
        marketing: Boolean(input.marketingConsent),
        marketingAt: input.marketingConsent ? now : undefined,
      },
    });
  } catch (e) {
    // Two requests for the same contact at once: the unique index lets only one through.
    if ((e as { code?: number })?.code === 11000) throw new AppError("ALREADY_REGISTERED", alreadyMsg, 409);
    throw e;
  }

  return { participantId: String(participant._id), sessionToken: await createSession(String(participant._id), String(campaign._id), now) };
}

export type LoginInput = { slug: string; channel: Channel; contact: string; password: string };

const wrong = () => new AppError("INVALID_CREDENTIALS", "That email or mobile number and password don't match. Check them and try again.", 401);

/** Sign a registered participant back in. The error is the same whether the contact or the password is wrong. */
export async function loginParticipant(input: LoginInput, now = new Date()): Promise<{ participantId: string; sessionToken: string }> {
  const campaign = await Campaign.findOne({ slug: String(input.slug).toLowerCase() });
  let identity;
  try {
    identity = identityOf(input.channel, input.contact);
  } catch {
    await bcrypt.compare(String(input.password ?? ""), DUMMY_HASH);
    throw wrong();
  }
  const p = campaign ? await Participant.findOne({ campaignId: campaign._id, ...identity.filter }) : null;
  if (!p || !p.passwordHash) {
    await bcrypt.compare(String(input.password ?? ""), DUMMY_HASH); // keep timing similar for unknown contacts
    throw wrong();
  }
  if (p.lockedUntil && p.lockedUntil > now) throw new AppError("LOCKED", "Too many failed attempts. Try again in a few minutes.", 429);

  if (!(await bcrypt.compare(String(input.password ?? "").slice(0, 200), p.passwordHash))) {
    // Atomic count, so parallel guesses cannot all slip under the limit.
    const after = await Participant.findOneAndUpdate({ _id: p._id }, { $inc: { failedLogins: 1 } }, { returnDocument: "after" });
    if (after && after.failedLogins >= MAX_FAILED) {
      await Participant.updateOne({ _id: p._id }, { $set: { failedLogins: 0, lockedUntil: new Date(now.getTime() + LOCK_MS) } });
    }
    throw wrong();
  }
  await Participant.updateOne({ _id: p._id }, { $set: { failedLogins: 0 }, $unset: { lockedUntil: "" } });
  return { participantId: String(p._id), sessionToken: await createSession(String(p._id), String(campaign!._id), now) };
}
