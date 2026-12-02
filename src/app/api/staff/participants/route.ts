import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import { pageParams, staffRoute } from "@/lib/auth/admin-route";
import { assertCampaignScope } from "@/lib/auth/server";
import { can } from "@/lib/permissions";
import { listParticipants } from "@/server/services/admin-participants";

export const runtime = "nodejs";

/** Stall search: masked phone numbers only. `waiting=1` lists people not yet checked in. */
export const GET = staffRoute(async ({ req, ctx }) => {
  if (!can(ctx, "participants.search")) throw new AppError("FORBIDDEN", "Not allowed.", 403);
  const p = pageParams(req, { page: 1, pageSize: 20 });
  if (!mongoose.isValidObjectId(p.campaignId)) throw new AppError("INVALID_INPUT", "campaignId required.", 400);
  assertCampaignScope(ctx, p.campaignId);
  const waitingOnly = new URL(req.url).searchParams.get("waiting") === "1";
  return listParticipants({ campaignId: p.campaignId, q: p.q, status: waitingOnly ? "waiting" : undefined, page: p.page, pageSize: p.pageSize });
});
