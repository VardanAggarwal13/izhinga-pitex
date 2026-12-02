import { headers } from "next/headers";
import { AppError } from "@/lib/http";
import { getCampaignIdBySlug } from "@/server/services/campaign";
import { getSession, type SessionInfo } from "@/server/services/auth/session";

/**
 * Resolve the signed-in visitor for a participant API call. The browser sends the campaign it is
 * looking at in `x-campaign-slug`; a session for a different campaign is rejected (401) so a
 * person registered in one campaign cannot be shown, or spin in, another.
 */
export async function requireParticipant(): Promise<SessionInfo> {
  const hdrs = await headers();
  const slug = hdrs.get("x-campaign-slug");
  const campaignId = slug ? await getCampaignIdBySlug(slug) : undefined;
  const session = await getSession(hdrs, campaignId ? String(campaignId) : undefined);
  if (!session) throw new AppError("UNAUTHENTICATED", "Please register to continue.", 401);
  return session;
}
