import { cookies } from "next/headers";
import { z } from "zod";
import { AppError, assertSameOrigin, handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import {
  confirmMfaEnrollment,
  staffFromSession,
  startMfaEnrollment,
  STAFF_COOKIE,
} from "@/server/services/auth/staff";

export const runtime = "nodejs";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }),
  z.object({ action: z.literal("confirm"), code: z.string().regex(/^\d{6}$/) }),
]);

/** Authenticator-app enrolment for a freshly signed-in staff member (session not yet MFA-verified). */
export const POST = handle(async (requestId, req: Request) => {
  assertSameOrigin(req);
  await connectDb();
  const token = (await cookies()).get(STAFF_COOKIE)?.value ?? "";
  const s = await staffFromSession(token);
  if (!s) throw new AppError("UNAUTHENTICATED", "Please sign in.", 401);
  const input = body.parse(await req.json());
  if (input.action === "start") return ok(await startMfaEnrollment(s.staffId), requestId);
  await confirmMfaEnrollment(s.staffId, token, input.code);
  return ok({ mfaVerified: true }, requestId);
});
