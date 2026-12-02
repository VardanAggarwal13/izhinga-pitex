import { z } from "zod";
import { cookies } from "next/headers";
import { assertSameOrigin, getClientIp, handle, ok, rateLimit } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { signInWithGoogle } from "@/server/services/auth/google";
import { getParticipantState } from "@/server/services/participant";
import { applyAuthCookies } from "@/lib/auth/cookies";

export const runtime = "nodejs";

const body = z.object({
  slug: z.string().min(1).max(64),
  credential: z.string().min(20).max(4096),
  termsConsent: z.literal(true),
  marketingConsent: z.boolean().optional(),
});

export const POST = handle(async (requestId, req: Request) => {
  assertSameOrigin(req);
  rateLimit(`google-signin:${getClientIp(req)}`, 40, 10 * 60 * 1000);
  const input = body.parse(await req.json());
  await connectDb();
  const anonymousSession = (await cookies()).get("pitex_anon")?.value;
  const { participantId, cookies: authCookies } = await signInWithGoogle({ ...input, anonymousSession, headers: req.headers });
  const state = await getParticipantState(participantId);
  return applyAuthCookies(ok({ participantId, state }, requestId), authCookies);
});
