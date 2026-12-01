import mongoose from "mongoose";
import { AppError, getClientIp, rateLimit } from "@/lib/http";
import { staffRoute } from "@/lib/auth/admin-route";
import { assertCampaignScope } from "@/lib/auth/server";
import { can } from "@/lib/permissions";
import { lookupClaim } from "@/server/services/claims";

export const runtime = "nodejs";

export const POST = staffRoute(async ({ req, ctx }) => {
  if (!can(ctx, "claims.view")) throw new AppError("FORBIDDEN", "Not allowed.", 403);
  rateLimit(`lookup:${ctx.staffId}:${getClientIp(req)}`, 120, 60_000);
  const body = (await req.json().catch(() => ({}))) as { campaignId?: string; token?: string };
  const campaignId = String(body.campaignId ?? "");
  if (!mongoose.isValidObjectId(campaignId)) throw new AppError("INVALID_INPUT", "campaignId required.", 400);
  assertCampaignScope(ctx, campaignId);
  return lookupClaim(String(body.token ?? ""), campaignId);
});
