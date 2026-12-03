import { randomBytes } from "node:crypto";
import { APIError } from "better-auth/api";
import { AppError } from "@/lib/http";
import { getVisitorAuth } from "@/lib/auth/better-auth";
import { visitorLoginEmail } from "@/lib/auth/visitor-identity";
import { assertDeviceUnderLimit, deviceEntries } from "./device";
import { emailHash, encryptText, encryptPhone, phoneHash } from "@/lib/crypto/phone";
import { normalizeEmail } from "@/lib/validation/email";
import { normalizeIndianMobile } from "@/lib/validation/phone";
import { cleanName, emailError, mobileError, nameError } from "@/lib/validation/registration";
import { Campaign, EventLog, Participant } from "@/server/models";


/** Turn the typed email and mobile number into the lookup hashes and encrypted copies, or fail with a clear message. */
function identityOf(emailInput: string, phoneInput: string) {
  const email = normalizeEmail(emailInput);
  if (!email) throw new AppError("INVALID_EMAIL", "Enter a valid email address.", 400);
  const phone = normalizeIndianMobile(phoneInput);
  if (!phone) throw new AppError("INVALID_PHONE", "Enter a valid 10-digit Indian mobile number.", 400);
  const eh = emailHash(email);
  const ph = phoneHash(phone);
  return {
    email,
    emailHash: eh,
    phoneHash: ph,
    fields: { emailHash: eh, encryptedEmail: encryptText(email), phoneHash: ph, encryptedPhone: encryptPhone(phone) },
  };
}

export type RegisterInput = {
  slug: string;
  name: string;
  email: string;
  phone: string;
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
 * Register a participant with a name, an email and a mobile number, and sign them in. There is no password and no
 * code sent to the contact, so the contact is not proven to be theirs (`identityVerified` stays false; only Google
 * sign-in sets it). Someone who comes back with a contact that is already registered is signed in to the same entry.
 */
export async function registerParticipant(input: RegisterInput, now = new Date()): Promise<AuthResult> {
  if (input.termsConsent !== true) throw new AppError("CONSENT_REQUIRED", "Please accept the campaign terms.", 400);
  // The same checks the form runs, repeated here because the browser can be bypassed.
  const badName = nameError(input.name);
  if (badName) throw new AppError("INVALID_NAME", `${badName}.`, 400);
  const name = cleanName(input.name);
  const badEmail = emailError(input.email);
  if (badEmail) throw new AppError("INVALID_EMAIL", `${badEmail}.`, 400);
  const badPhone = mobileError(input.phone);
  if (badPhone) throw new AppError("INVALID_PHONE", `${badPhone}.`, 400);
  const identity = identityOf(input.email, input.phone);

  const campaign = await Campaign.findOne({ slug: String(input.slug).toLowerCase() })
    .select("_id status termsVersion")
    .lean<{ _id: unknown; status: string; termsVersion?: string } | null>();
  if (!campaign) throw new AppError("CAMPAIGN_NOT_FOUND", "We couldn't find this campaign.", 404);

  // The sign-in account follows the email, so the same inbox is the same person whether they type it or use Google.
  const email = visitorLoginEmail("email", input.email);
  // These three reads do not depend on each other, so they run together: one round trip to the database, not three.
  const [found, entries, scan] = await Promise.all([
    // Either detail finds the person: the same email or the same mobile number is the same entry.
    Participant.find({ campaignId: campaign._id, $or: [{ emailHash: identity.emailHash }, { phoneHash: identity.phoneHash }] })
      .select("_id name authUserId emailHash phoneHash")
      .limit(2)
      .lean<{ _id: unknown; name: string; authUserId?: string; emailHash?: string; phoneHash?: string }[]>(),
    deviceEntries(campaign._id, input.anonymousSession),
    input.anonymousSession
      ? EventLog.findOne({ campaignId: campaign._id, anonymousSession: input.anonymousSession }).select("source").sort({ createdAt: -1 }).lean<{ source?: string } | null>()
      : Promise.resolve(null),
  ]);
  if (found.length > 1) {
    // The email belongs to one entry and the mobile number to another: we cannot tell which is theirs.
    throw new AppError("DETAILS_CONFLICT", "This email and mobile number belong to different entries. Use the same details you registered with.", 409);
  }
  const existing = found[0];
  if (existing) {
    // Returning visitor: same entry, new session. Any detail we did not have yet (for example a Google sign-up has no mobile number) is added.
    const signed = await openSession(email, existing.name, input.headers);
    const set: Record<string, unknown> = {};
    if (existing.authUserId !== signed.response.user.id) set.authUserId = signed.response.user.id;
    if (!existing.emailHash) Object.assign(set, { emailHash: identity.fields.emailHash, encryptedEmail: identity.fields.encryptedEmail });
    if (!existing.phoneHash) Object.assign(set, { phoneHash: identity.fields.phoneHash, encryptedPhone: identity.fields.encryptedPhone });
    if (Object.keys(set).length) await Participant.updateOne({ _id: existing._id }, { $set: set });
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
      authMethod: "email",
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
      const winner = await Participant.findOne({ campaignId: campaign._id, $or: [{ emailHash: identity.emailHash }, { phoneHash: identity.phoneHash }] }).select("_id");
      if (winner) return { participantId: String(winner._id), cookies: signed.headers };
    }
    throw e;
  }
}
