import { z } from "zod";
import { cookies } from "next/headers";
import { assertSameOrigin, getClientIp, handle, ok, rateLimit } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { signInWithGoogle } from "@/server/services/auth/google";
import { SESSION_COOKIE, SESSION_TTL_MS } from "@/server/services/auth/session";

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
  const { participantId, sessionToken } = await signInWithGoogle({ ...input, anonymousSession });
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
