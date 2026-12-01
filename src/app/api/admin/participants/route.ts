import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import { adminRoute, pageParams } from "@/lib/auth/admin-route";
import { assertCampaignScope } from "@/lib/auth/server";
import { listParticipants } from "@/server/services/admin-participants";

export const runtime = "nodejs";

export const GET = adminRoute(async ({ req, ctx }) => {
  const p = pageParams(req);
  if (!mongoose.isValidObjectId(p.campaignId)) throw new AppError("INVALID_INPUT", "campaignId required.", 400);
  assertCampaignScope(ctx, p.campaignId);
  return listParticipants({ campaignId: p.campaignId, q: p.q, page: p.page, pageSize: p.pageSize });
});
