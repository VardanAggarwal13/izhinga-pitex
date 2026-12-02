import { z } from "zod";
import { cookies } from "next/headers";
import { assertSameOrigin, getClientIp, handle, ok, rateLimit } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { registerParticipant } from "@/server/services/auth/register";
import { getParticipantState } from "@/server/services/participant";
import { applyAuthCookies } from "@/lib/auth/cookies";

export const runtime = "nodejs";

const body = z.object({
  slug: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(60),
  channel: z.enum(["email", "phone"]),
  contact: z.string().trim().min(5).max(254),
  termsConsent: z.literal(true),
  marketingConsent: z.boolean().optional(),
});

export const POST = handle(async (requestId, req: Request) => {
  assertSameOrigin(req);
  // Without a verification code, registration is the thing to rate-limit.
  rateLimit(`register:${getClientIp(req)}`, 12, 10 * 60 * 1000);
  const input = body.parse(await req.json());
  await connectDb();
  const anonymousSession = (await cookies()).get("pitex_anon")?.value;
  const { participantId, cookies: authCookies } = await registerParticipant({ ...input, anonymousSession, headers: req.headers });
  const state = await getParticipantState(participantId);
  return applyAuthCookies(ok({ participantId, state }, requestId), authCookies);
});
