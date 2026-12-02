import mongoose from "mongoose";
import { z } from "zod";
import { AppError, handle } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { assertCampaignScope, requireStaff } from "@/lib/auth/server";
import { can } from "@/lib/permissions";
import { participantQuery, toFilters } from "@/lib/validation/participant-filters";
import { buildParticipantsExport } from "@/server/services/participants-export";

export const runtime = "nodejs";
export const maxDuration = 60;

const params = participantQuery.extend({ campaignId: z.string().min(1), pii: z.enum(["1"]).optional() });

/** CSV download of the filtered participants and their prizes. Full contacts need pii=1 and are audited. */
export const GET = handle(async (_requestId, req: Request) => {
  await connectDb();
  const ctx = await requireStaff(["admin"]);
  const parsed = params.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success || !mongoose.isValidObjectId(parsed.data.campaignId)) throw new AppError("INVALID_INPUT", "One of the filters is not valid.", 400);
  const { campaignId, pii, ...rest } = parsed.data;
  assertCampaignScope(ctx, campaignId);
  if (pii && !can(ctx, "export.pii")) throw new AppError("FORBIDDEN", "Not allowed.", 403);
  const { filename, csv } = await buildParticipantsExport(toFilters(campaignId, rest), Boolean(pii), { id: ctx.staffId, label: ctx.email });
  return new Response(`﻿${csv}`, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${filename}"`, "cache-control": "no-store" },
  });
});
