import { z } from "zod";
import { assertSameOrigin, getClientIp, handle, ok, rateLimit } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { loginParticipant } from "@/server/services/auth/register";
import { SESSION_COOKIE, SESSION_TTL_MS } from "@/server/services/auth/session";

export const runtime = "nodejs";

const body = z.object({
  slug: z.string().min(1).max(64),
  channel: z.enum(["email", "phone"]),
  contact: z.string().trim().min(5).max(254),
  password: z.string().min(1).max(200),
});

export const POST = handle(async (requestId, req: Request) => {
  assertSameOrigin(req);
  rateLimit(`participant-login:${getClientIp(req)}`, 30, 10 * 60 * 1000);
  const input = body.parse(await req.json());
  await connectDb();
  const { participantId, sessionToken } = await loginParticipant(input);
  const res = ok({ participantId }, requestId);
  res.cookies.set(SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  return res;
});
