import { z } from "zod";
import mongoose from "mongoose";
import { adminRoute } from "@/lib/auth/admin-route";
import { createRewardConfig } from "@/server/services/reward-config";

export const runtime = "nodejs";

const body = z.object({
  campaignId: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid campaign"),
  weights: z.record(z.string(), z.number()),
});

export const POST = adminRoute(async ({ req, actor }) => {
  const b = body.parse(await req.json());
  return createRewardConfig(b.campaignId, b.weights, actor);
});
