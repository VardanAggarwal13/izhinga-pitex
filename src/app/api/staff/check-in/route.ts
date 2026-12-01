import { z } from "zod";
import mongoose from "mongoose";
import { AppError, assertSameOrigin, handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { assertCampaignScope, requireStaff } from "@/lib/auth/server";
import { can } from "@/lib/permissions";
import { Participant } from "@/server/models";
import { confirmCheckIn } from "@/server/services/activity";

export const runtime = "nodejs";

const body = z.object({ participantId: z.string().min(1).max(40) });

export const POST = handle(async (requestId, req: Request) => {
  assertSameOrigin(req);
  await connectDb();
  const ctx = await requireStaff();
  if (!can(ctx, "checkin")) throw new AppError("FORBIDDEN", "Not allowed.", 403);
  const { participantId } = body.parse(await req.json());
  if (!mongoose.isValidObjectId(participantId)) throw new AppError("NOT_FOUND", "Participant not found.", 404);
  const p = await Participant.findById(participantId).select("campaignId");
  if (!p) throw new AppError("NOT_FOUND", "Participant not found.", 404);
  assertCampaignScope(ctx, String(p.campaignId));
  await confirmCheckIn(participantId, ctx.staffId, String(p.campaignId));
  return ok({ eligible: true }, requestId);
});
