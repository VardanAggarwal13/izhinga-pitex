import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import { adminRoute, pageParams } from "@/lib/auth/admin-route";
import { assertCampaignScope } from "@/lib/auth/server";
import { listSpins } from "@/server/services/admin-spins";

export const runtime = "nodejs";

export const GET = adminRoute(async ({ req, ctx }) => {
  const p = pageParams(req);
  if (!mongoose.isValidObjectId(p.campaignId)) throw new AppError("INVALID_INPUT", "campaignId required.", 400);
  assertCampaignScope(ctx, p.campaignId);
  const attempt = p.attempt === "1" ? 1 : p.attempt === "2" ? 2 : undefined;
  return listSpins({ campaignId: p.campaignId, attempt, page: p.page, pageSize: p.pageSize });
});
