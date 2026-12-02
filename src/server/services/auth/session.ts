import { getVisitorAuth } from "@/lib/auth/better-auth";
import { Participant } from "@/server/models";

export type SessionInfo = { participantId: string; campaignId: string };

/**
 * The visitor behind this request, from their better-auth session cookie: the participant record linked to the
 * signed-in user. When `campaignId` is given, only that campaign's participant counts, so a person registered
 * in one campaign cannot be shown, or spin in, another.
 */
export async function getSession(headers: Headers, campaignId?: string): Promise<SessionInfo | null> {
  const session = await (await getVisitorAuth()).api.getSession({ headers });
  if (!session) return null;
  const p = await Participant.findOne({ authUserId: session.user.id, ...(campaignId ? { campaignId } : {}) })
    .sort({ createdAt: -1 })
    .select("_id campaignId")
    .lean<{ _id: unknown; campaignId: unknown } | null>();
  return p ? { participantId: String(p._id), campaignId: String(p.campaignId) } : null;
}
