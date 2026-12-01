import { z } from "zod";
import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import { adminRoute } from "@/lib/auth/admin-route";
import { CAMPAIGN_STATUSES } from "@/server/models";
import { setCampaignStatus, updateCampaign } from "@/server/services/campaign-admin";

export const runtime = "nodejs";

const statusBody = z.object({ status: z.enum(CAMPAIGN_STATUSES) }).strict();

/** PATCH { status } changes the lifecycle; any other body is a settings update. */
export const PATCH = adminRoute<{ id: string }>(async ({ req, actor, params }) => {
  if (!mongoose.isValidObjectId(params.id)) throw new AppError("NOT_FOUND", "Campaign not found.", 404);
  const body = await req.json();
  const s = statusBody.safeParse(body);
  if (s.success) {
    await setCampaignStatus(params.id, s.data.status, actor);
    return { status: s.data.status };
  }
  await updateCampaign(params.id, body, actor);
  return { updated: true };
});
