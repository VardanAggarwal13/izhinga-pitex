import { z } from "zod";
import { cookies } from "next/headers";
import { assertSameOrigin, getClientIp, handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { rateLimitShared } from "@/lib/db/rate-limit";
import { registerParticipant } from "@/server/services/auth/register";
import { getParticipantState } from "@/server/services/participant";
import { applyAuthCookies } from "@/lib/auth/cookies";
import { newToken } from "@/lib/crypto/tokens";
import { DEVICE_COOKIE, DEVICE_COOKIE_MAX_AGE } from "@/server/services/auth/device";

export const runtime = "nodejs";

const body = z.object({
  slug: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(60),
  email: z.string().trim().min(5).max(254),
  phone: z.string().trim().min(10).max(20),
  termsConsent: z.literal(true),
  marketingConsent: z.boolean().optional(),
});

export const POST = handle(async (requestId, req: Request) => {
  assertSameOrigin(req);
  // Without a verification code, registration is the thing to rate-limit. The limit is per network address and generous,
  // because a whole venue (stall Wi-Fi, one mobile-carrier address) can share one: it only stops scripted floods.
  await connectDb();
  await rateLimitShared(`register:${getClientIp(req)}`, 400, 10 * 60 * 1000);
  const input = body.parse(await req.json());
  const existingDevice = (await cookies()).get(DEVICE_COOKIE)?.value;
  const anonymousSession = existingDevice ?? newToken(16);
  const { participantId, cookies: authCookies } = await registerParticipant({ ...input, anonymousSession, headers: req.headers });
  const state = await getParticipantState(participantId);
  const res = applyAuthCookies(ok({ participantId, state }, requestId), authCookies);
  if (!existingDevice) res.cookies.set(DEVICE_COOKIE, anonymousSession, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DEVICE_COOKIE_MAX_AGE });
  return res;
});
