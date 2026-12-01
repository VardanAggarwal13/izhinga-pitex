import { z } from "zod";
import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import { adminRoute } from "@/lib/auth/admin-route";
import { disableStaff, enableStaff, resetMfa, setRole } from "@/server/services/team";

export const runtime = "nodejs";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("disable") }),
  z.object({ action: z.literal("enable") }),
  z.object({ action: z.literal("reset_mfa") }),
  z.object({ action: z.literal("role"), role: z.enum(["admin", "staff"]) }),
]);

export const PATCH = adminRoute<{ id: string }>(async ({ req, actor, params }) => {
  if (!mongoose.isValidObjectId(params.id)) throw new AppError("NOT_FOUND", "Account not found.", 404);
  const b = body.parse(await req.json());
  if (b.action === "disable") await disableStaff(params.id, actor);
  else if (b.action === "enable") await enableStaff(params.id, actor);
  else if (b.action === "reset_mfa") await resetMfa(params.id, actor);
  else await setRole(params.id, b.role, actor);
  return { ok: true };
});
