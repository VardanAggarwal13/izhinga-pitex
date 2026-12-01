import { hashToken, newToken } from "@/lib/crypto/tokens";
import { Session } from "@/server/models";

export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
export const SESSION_COOKIE = "pitex_session";

export type SessionInfo = { participantId: string; campaignId: string };

export async function createSession(participantId: string, campaignId: string, now = new Date()): Promise<string> {
  const token = newToken();
  await Session.create({
    tokenHash: hashToken(token),
    participantId,
    campaignId,
    expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
  });
  return token;
}

/** Returns the session, or null when unknown, expired, or issued for a different campaign. */
export async function getSession(token: string, campaignId?: string, now = new Date()): Promise<SessionInfo | null> {
  if (!token) return null;
  const s = await Session.findOne({ tokenHash: hashToken(token) });
  if (!s || s.expiresAt <= now) return null; // TTL deletion can lag, so check expiry explicitly
  if (campaignId && String(s.campaignId) !== String(campaignId)) return null;
  return { participantId: String(s.participantId), campaignId: String(s.campaignId) };
}
