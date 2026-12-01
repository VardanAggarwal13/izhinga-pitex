import { z } from "zod";
import { AppError, assertSameOrigin, getClientIp, handle, ok, rateLimit } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { assertCampaignScope, requireStaff } from "@/lib/auth/server";
import { can } from "@/lib/permissions";
import { redeemClaim } from "@/server/services/claims";

export const runtime = "nodejs";

const body = z.object({ token: z.string().min(4).max(200), campaignId: z.string().min(1).max(40).optional() });

export const POST = handle(async (requestId, req: Request) => {
  assertSameOrigin(req);
  await connectDb();
  const ctx = await requireStaff();
  if (!can(ctx, "claims.redeem")) throw new AppError("FORBIDDEN", "Not allowed.", 403);
  rateLimit(`redeem:${ctx.staffId}:${getClientIp(req)}`, 60, 60_000);
  const input = body.parse(await req.json());
  // A scoped staff member with exactly one campaign does not need to choose one.
  const campaignId = input.campaignId ?? (ctx.campaignIds !== "all" && ctx.campaignIds.length === 1 ? ctx.campaignIds[0] : undefined);
  if (!campaignId) throw new AppError("CAMPAIGN_REQUIRED", "Choose a campaign.", 400);
  assertCampaignScope(ctx, campaignId);
  return ok(await redeemClaim({ token: input.token, staffId: ctx.staffId, campaignId }), requestId);
});
