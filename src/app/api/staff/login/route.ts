import { z } from "zod";
import { assertSameOrigin, getClientIp, handle, ok, rateLimit } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { loginStaff, STAFF_COOKIE, STAFF_SESSION_MS } from "@/server/services/auth/staff";

export const runtime = "nodejs";

const body = z.object({
  email: z.string().email().max(200),
  password: z.string().min(1).max(200),
  totp: z.string().regex(/^\d{6}$/).optional(),
});

export const POST = handle(async (requestId, req: Request) => {
  assertSameOrigin(req);
  rateLimit(`staff-login:${getClientIp(req)}`, 20, 10 * 60_000);
  const input = body.parse(await req.json());
  await connectDb();
  const { token, mfaVerified, role } = await loginStaff(input.email, input.password, input.totp);
  const res = ok({ role, mfaVerified }, requestId);
  res.cookies.set(STAFF_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: STAFF_SESSION_MS / 1000,
  });
  return res;
});
