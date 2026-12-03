import { z } from "zod";
import { cookies } from "next/headers";
import { assertSameOrigin, getClientIp, handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { rateLimitShared } from "@/lib/db/rate-limit";
import { signInWithGoogle } from "@/server/services/auth/google";
import { getParticipantState } from "@/server/services/participant";
import { applyAuthCookies } from "@/lib/auth/cookies";
import { newToken } from "@/lib/crypto/tokens";
import { DEVICE_COOKIE, DEVICE_COOKIE_MAX_AGE } from "@/server/services/auth/device";

export const runtime = "nodejs";

const body = z.object({
  slug: z.string().min(1).max(64),
  credential: z.string().min(20).max(4096),
  termsConsent: z.literal(true),
  marketingConsent: z.boolean().optional(),
});

export const POST = handle(async (requestId, req: Request) => {
  assertSameOrigin(req);
  await connectDb();
  await rateLimitShared(`google-signin:${getClientIp(req)}`, 400, 10 * 60 * 1000);
  const input = body.parse(await req.json());
  const existingDevice = (await cookies()).get(DEVICE_COOKIE)?.value;
  const anonymousSession = existingDevice ?? newToken(16);
  const { participantId, cookies: authCookies } = await signInWithGoogle({ ...input, anonymousSession, headers: req.headers });
  const state = await getParticipantState(participantId);
  const res = applyAuthCookies(ok({ participantId, state }, requestId), authCookies);
  if (!existingDevice) res.cookies.set(DEVICE_COOKIE, anonymousSession, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DEVICE_COOKIE_MAX_AGE });
  return res;
});
