import { cookies, headers } from "next/headers";
import { AppError } from "@/lib/http";
import { Campaign } from "@/server/models";
import { getSession, SESSION_COOKIE, type SessionInfo } from "@/server/services/auth/session";

/**
 * Resolve the signed-in visitor for a participant API call. The browser sends the campaign it is
 * looking at in `x-campaign-slug`; a session issued for a different campaign is rejected (401) so a
 * person registered in one campaign cannot be shown, or spin in, another.
 */
export async function requireParticipant(): Promise<SessionInfo> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  const slug = (await headers()).get("x-campaign-slug");
  let campaignId: string | undefined;
  if (slug) {
    const c = await Campaign.findOne({ slug: slug.toLowerCase() }).select("_id");
    if (!c) throw new AppError("NOT_FOUND", "Campaign not found.", 404);
    campaignId = String(c._id);
  }
  const session = await getSession(token, campaignId);
  if (!session) throw new AppError("UNAUTHENTICATED", "Please register to continue.", 401);
  return session;
}
