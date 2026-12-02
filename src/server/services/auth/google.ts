import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import { AppError } from "@/lib/http";
import { emailHash, encryptText } from "@/lib/crypto/phone";
import { normalizeEmail } from "@/lib/validation/email";
import { Campaign, EventLog, Participant } from "@/server/models";
import { getVisitorAuth } from "@/lib/auth/better-auth";
import type { AuthResult } from "./register";

const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export type GoogleProfile = { email: string; name: string };

/** The OAuth client ID is public by design (it is sent to the browser), so one variable serves both sides. */
export function googleClientId(): string | undefined {
  return process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || undefined;
}

/**
 * Verify a Google ID token ("credential"): signature against Google's published keys, issuer, audience
 * (must be OUR client ID), expiry, and a verified email. Keys and client ID can be injected for tests.
 */
export async function verifyGoogleIdToken(
  idToken: string,
  opts: { keys?: JWTVerifyGetKey; clientId?: string } = {},
): Promise<GoogleProfile> {
  const clientId = opts.clientId ?? googleClientId();
  if (!clientId) throw new AppError("GOOGLE_NOT_CONFIGURED", "Google sign-in is not available right now.", 503);
  let payload;
  try {
    ({ payload } = await jwtVerify(idToken, opts.keys ?? googleKeys, { issuer: GOOGLE_ISSUERS, audience: clientId, algorithms: ["RS256"] }));
  } catch {
    throw new AppError("INVALID_GOOGLE_TOKEN", "We couldn't verify your Google sign-in. Please try again.", 401);
  }
  const email = normalizeEmail(String(payload.email ?? ""));
  if (!email || payload.email_verified !== true) {
    throw new AppError("EMAIL_NOT_VERIFIED", "Your Google account's email address is not verified.", 401);
  }
  const name = String(payload.given_name ?? payload.name ?? "").trim().slice(0, 60) || "Guest";
  return { email, name };
}

export type GoogleSignInInput = {
  slug: string;
  credential: string;
  termsConsent: true;
  marketingConsent?: boolean;
  anonymousSession?: string;
  /** The request headers, so better-auth ties the session to this browser. */
  headers: Headers;
};

/** Sign in (or register) with Google. The same inbox is the same participant as an email sign-up. */
export async function signInWithGoogle(
  input: GoogleSignInInput,
  now = new Date(),
  opts: { keys?: JWTVerifyGetKey; clientId?: string } = {},
): Promise<AuthResult> {
  if (input.termsConsent !== true) throw new AppError("CONSENT_REQUIRED", "Please accept the campaign terms.", 400);
  const [profile, campaign] = await Promise.all([
    verifyGoogleIdToken(String(input.credential), opts),
    Campaign.findOne({ slug: String(input.slug).toLowerCase(), status: "live" })
      .select("_id termsVersion")
      .lean<{ _id: unknown; termsVersion?: string } | null>(),
  ]);
  if (!campaign) throw new AppError("CAMPAIGN_NOT_LIVE", "This campaign isn't open right now.", 409);

  const scan = input.anonymousSession
    ? await EventLog.findOne({ campaignId: campaign._id, anonymousSession: input.anonymousSession })
        .select("source")
        .sort({ createdAt: -1 })
        .lean<{ source?: string } | null>()
    : null;

  // better-auth checks the Google token again and creates the user and the session cookie (see mapProfileToUser in better-auth.ts).
  const signed = await (await getVisitorAuth()).api.signInSocial({
    body: { provider: "google", idToken: { token: String(input.credential) } },
    headers: input.headers,
    returnHeaders: true,
  });
  const authUserId = (signed.response as { user?: { id: string } }).user?.id;
  if (!authUserId) throw new AppError("INVALID_GOOGLE_TOKEN", "We couldn't verify your Google sign-in. Please try again.", 401);

  const hash = emailHash(profile.email);
  const participant = await Participant.findOneAndUpdate(
    { campaignId: campaign._id, emailHash: hash },
    {
      $setOnInsert: {
        name: profile.name,
        authMethod: "google",
        emailHash: hash,
        encryptedEmail: encryptText(profile.email),
        identityVerified: true,
        registeredAt: now,
        ...(scan?.source ? { source: scan.source } : {}),
        consent: {
          termsVersion: campaign.termsVersion,
          termsAcceptedAt: now,
          marketing: Boolean(input.marketingConsent),
          marketingAt: input.marketingConsent ? now : undefined,
        },
      },
    },
    { upsert: true, returnDocument: "after" },
  )
    .select("_id")
    .lean<{ _id: unknown } | null>();
  // Link (or re-link) the campaign record to the signed-in user.
  await Participant.updateOne({ _id: participant!._id }, { $set: { authUserId } });
  return { participantId: String(participant!._id), cookies: signed.headers };
}
