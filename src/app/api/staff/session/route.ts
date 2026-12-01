import { handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { requireStaff } from "@/lib/auth/server";

export const runtime = "nodejs";

/** Who am I? Used by the login page after MFA setup completes. */
export const GET = handle(async (requestId) => {
  await connectDb();
  const ctx = await requireStaff();
  return ok({ role: ctx.role, name: ctx.name, email: ctx.email }, requestId);
});
