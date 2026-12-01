import { z } from "zod";
import mongoose from "mongoose";
import { AppError, handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { assertCampaignScope, requireStaff } from "@/lib/auth/server";
import { istDayRange } from "@/lib/time";
import { getOverview } from "@/server/services/metrics";

export const runtime = "nodejs";

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const query = z.object({
  campaignId: z.string().min(1),
  from: ymd.optional(),
  to: ymd.optional(),
  source: z.string().max(32).optional(),
  staffId: z.string().max(40).optional(),
});

export const GET = handle(async (requestId, req: Request) => {
  await connectDb();
  const ctx = await requireStaff(["admin"]);
  const q = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  if (!mongoose.isValidObjectId(q.campaignId) || (q.staffId && !mongoose.isValidObjectId(q.staffId))) {
    throw new AppError("INVALID_INPUT", "Invalid filter.", 400);
  }
  assertCampaignScope(ctx, q.campaignId);
  const range = q.from || q.to ? istDayRange(q.from ?? q.to!, q.to ?? q.from!) : {};
  return ok(await getOverview({ campaignId: q.campaignId, source: q.source, staffId: q.staffId, ...range }), requestId);
});
