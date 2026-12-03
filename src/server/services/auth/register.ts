import { randomBytes } from "node:crypto";
import { APIError } from "better-auth/api";
import { AppError } from "@/lib/http";
import { getVisitorAuth } from "@/lib/auth/better-auth";
import { visitorLoginEmail } from "@/lib/auth/visitor-identity";
import { assertDeviceUnderLimit, deviceEntries } from "./device";
import { emailHash, encryptText, encryptPhone, phoneHash } from "@/lib/crypto/phone";
import { normalizeEmail } from "@/lib/validation/email";
import { normalizeIndianMobile } from "@/lib/validation/phone";
import { cleanName, contactError, nameError } from "@/lib/validation/registration";
import { Campaign, EventLog, Participant } from "@/server/models";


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
  termsConsent: true;
  marketingConsent?: boolean;
  /** Anonymous analytics session (cookie), used only to attribute the QR source. */
  anonymousSession?: string;
  /** The request's headers, passed to better-auth so the session is tied to this browser. */
  headers: Headers;
};

/** What a sign-up or sign-in gives back: the participant, and the cookies better-auth wants set. */
export type AuthResult = { participantId: string; cookies: Headers };

const codeOf = (e: unknown) => String((e as { body?: { code?: string } })?.body?.code ?? "");

/**
 * Open a better-auth session for a contact. Visitors do not choose a password, so the account gets a random one
 * that nobody knows; it is replaced each time the same contact comes back, then used once to sign in.
 */
async function openSession(email: string, name: string, headers: Headers) {
  const auth = await getVisitorAuth();
  const password = randomBytes(24).toString("hex");
  try {
    return await auth.api.signUpEmail({ body: { email, password, name }, headers, returnHeaders: true });
  } catch (e) {
    if (!(e instanceof APIError) || !codeOf(e).includes("USER_ALREADY_EXISTS")) throw e;
  }
  const ctx = await auth.$context;
  const found = await ctx.internalAdapter.findUserByEmail(email);
  if (!found) throw new AppError("INTERNAL", "We couldn't sign you in. Please try again.", 500);
  await ctx.internalAdapter.updatePassword(found.user.id, await ctx.password.hash(password));
  return auth.api.signInEmail({ body: { email, password }, headers, returnHeaders: true });
}

/**
 * Register a participant with a name and an email or mobile number, and sign them in. There is no password and no
 * code sent to the contact, so the contact is not proven to be theirs (`identityVerified` stays false; only Google
 * sign-in sets it). Someone who comes back with a contact that is already registered is signed in to the same entry.
 */
export async function registerParticipant(input: RegisterInput, now = new Date()): Promise<AuthResult> {
  if (input.termsConsent !== true) throw new AppError("CONSENT_REQUIRED", "Please accept the campaign terms.", 400);
  // The same checks the form runs, repeated here because the browser can be bypassed.
  const badName = nameError(input.name);
  if (badName) throw new AppError("INVALID_NAME", `${badName}.`, 400);
  const name = cleanName(input.name);
  const badContact = contactError(input.channel, input.contact);
  if (badContact) throw new AppError(input.channel === "email" ? "INVALID_EMAIL" : "INVALID_PHONE", `${badContact}.`, 400);
  const identity = identityOf(input.channel, input.contact);

  const campaign = await Campaign.findOne({ slug: String(input.slug).toLowerCase() })
    .select("_id status termsVersion")
    .lean<{ _id: unknown; status: string; termsVersion?: string } | null>();
  if (!campaign) throw new AppError("CAMPAIGN_NOT_FOUND", "We couldn't find this campaign.", 404);

  const email = visitorLoginEmail(input.channel, input.contact);
  // These three reads do not depend on each other, so they run together: one round trip to the database, not three.
  const [existing, entries, scan] = await Promise.all([
    Participant.findOne({ campaignId: campaign._id, ...identity.filter }).select("_id name authUserId").lean<{ _id: unknown; name: string; authUserId?: string } | null>(),
    deviceEntries(campaign._id, input.anonymousSession),
    input.anonymousSession
      ? EventLog.findOne({ campaignId: campaign._id, anonymousSession: input.anonymousSession }).select("source").sort({ createdAt: -1 }).lean<{ source?: string } | null>()
      : Promise.resolve(null),
  ]);
  if (existing) {
    // Returning visitor: same entry, new session.
    const signed = await openSession(email, existing.name, input.headers);
    if (existing.authUserId !== signed.response.user.id) await Participant.updateOne({ _id: existing._id }, { $set: { authUserId: signed.response.user.id } });
    return { participantId: String(existing._id), cookies: signed.headers };
  }
  if (campaign.status !== "live") throw new AppError("CAMPAIGN_NOT_LIVE", "This campaign isn't open right now.", 409);
  // A new entry from a phone that has already entered is refused (returning visitors above are not affected).
  assertDeviceUnderLimit(entries);

  const signed = await openSession(email, name, input.headers);
  try {
    const participant = await Participant.create({
      campaignId: campaign._id,
      authUserId: signed.response.user.id,
      name,
      authMethod: identity.authMethod,
      ...identity.fields,
      identityVerified: false,
      registeredAt: now,
      ...(input.anonymousSession ? { deviceId: input.anonymousSession } : {}),
      ...(scan?.source ? { source: scan.source } : {}),
      consent: {
        termsVersion: campaign.termsVersion,
        termsAcceptedAt: now,
        marketing: Boolean(input.marketingConsent),
        marketingAt: input.marketingConsent ? now : undefined,
      },
    });
    return { participantId: String(participant._id), cookies: signed.headers };
  } catch (e) {
    // Two requests for the same contact at once: the unique index lets only one through; use the winner's entry.
    if ((e as { code?: number })?.code === 11000) {
      const winner = await Participant.findOne({ campaignId: campaign._id, ...identity.filter }).select("_id");
      if (winner) return { participantId: String(winner._id), cookies: signed.headers };
    }
    throw e;
  }
}
