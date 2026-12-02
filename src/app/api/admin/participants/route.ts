import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import { adminRoute, pageParams } from "@/lib/auth/admin-route";
import { assertCampaignScope } from "@/lib/auth/server";
import { participantQuery, toFilters } from "@/lib/validation/participant-filters";
import { listParticipants } from "@/server/services/admin-participants";

export const runtime = "nodejs";

export const GET = adminRoute(async ({ req, ctx }) => {
  const p = pageParams(req);
  if (!mongoose.isValidObjectId(p.campaignId)) throw new AppError("INVALID_INPUT", "campaignId required.", 400);
  assertCampaignScope(ctx, p.campaignId);
  const parsed = participantQuery.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) throw new AppError("INVALID_INPUT", "One of the filters is not valid.", 400);
  return listParticipants({ ...toFilters(p.campaignId, parsed.data), page: p.page, pageSize: p.pageSize });
});
