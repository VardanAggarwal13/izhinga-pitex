import { z } from "zod";
import mongoose from "mongoose";
import { AppError, handle } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { assertCampaignScope, requireStaff } from "@/lib/auth/server";
import { can } from "@/lib/permissions";
import { istDayRange } from "@/lib/time";
import { buildExport } from "@/server/services/export";

export const runtime = "nodejs";

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const query = z.object({
  campaignId: z.string().min(1),
  kind: z.enum(["participants", "spins", "claims"]),
  from: ymd.optional(),
  to: ymd.optional(),
  source: z.string().max(32).optional(),
  staffId: z.string().max(40).optional(),
  pii: z.enum(["1"]).optional(),
});

/** Scoped CSV download. Admin only; full phone numbers need pii=1 and are audited. */
export const GET = handle(async (_requestId, req: Request) => {
  await connectDb();
  const ctx = await requireStaff(["admin"]);
  if (!can(ctx, "reports.export")) throw new AppError("FORBIDDEN", "Not allowed.", 403);
  const q = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  if (!mongoose.isValidObjectId(q.campaignId) || (q.staffId && !mongoose.isValidObjectId(q.staffId))) {
    throw new AppError("INVALID_INPUT", "Invalid filter.", 400);
  }
  assertCampaignScope(ctx, q.campaignId);
  if (q.pii && !can(ctx, "export.pii")) throw new AppError("FORBIDDEN", "Not allowed.", 403);

  const range = q.from || q.to ? istDayRange(q.from ?? q.to!, q.to ?? q.from!) : {};
  const { filename, csv } = await buildExport(
    { campaignId: q.campaignId, kind: q.kind, source: q.source, staffId: q.staffId, includePii: Boolean(q.pii), ...range },
    { id: ctx.staffId, label: ctx.email },
  );
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
    },
  });
});
