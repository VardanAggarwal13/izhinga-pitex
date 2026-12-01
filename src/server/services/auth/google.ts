import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import { AppError } from "@/lib/http";
import { emailHash, encryptText } from "@/lib/crypto/phone";
import { normalizeEmail } from "@/lib/validation/email";
import { Campaign, EventLog, Participant } from "@/server/models";
import { createSession } from "./session";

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
};

/** Sign in (or register) with Google. The same inbox is the same participant as an email sign-up. */
export async function signInWithGoogle(
  input: GoogleSignInInput,
  now = new Date(),
  opts: { keys?: JWTVerifyGetKey; clientId?: string } = {},
): Promise<{ participantId: string; sessionToken: string }> {
  if (input.termsConsent !== true) throw new AppError("CONSENT_REQUIRED", "Please accept the campaign terms.", 400);
  const profile = await verifyGoogleIdToken(String(input.credential), opts);

  const campaign = await Campaign.findOne({ slug: String(input.slug).toLowerCase(), status: "live" });
  if (!campaign) throw new AppError("CAMPAIGN_NOT_LIVE", "This campaign isn't open right now.", 409);

  const scan = input.anonymousSession
    ? await EventLog.findOne({ campaignId: campaign._id, anonymousSession: input.anonymousSession }).sort({ createdAt: -1 })
    : null;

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
  );
  const sessionToken = await createSession(String(participant!._id), String(campaign._id), now);
  return { participantId: String(participant!._id), sessionToken };
}
