import { z } from "zod";
import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import { adminRoute } from "@/lib/auth/admin-route";
import { disableStaff, enableStaff } from "@/server/services/team";

export const runtime = "nodejs";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("disable") }),
  z.object({ action: z.literal("enable") }),
]);

export const PATCH = adminRoute<{ id: string }>(async ({ req, actor, params }) => {
  if (!mongoose.isValidObjectId(params.id)) throw new AppError("NOT_FOUND", "Account not found.", 404);
  const b = body.parse(await req.json());
  if (b.action === "disable") await disableStaff(params.id, actor);
  else await enableStaff(params.id, actor);
  return { ok: true };
});
