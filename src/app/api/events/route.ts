import { cookies } from "next/headers";
import { z } from "zod";
import { assertSameOrigin, getClientIp, handle, ok, rateLimit } from "@/lib/http";
import { newToken } from "@/lib/crypto/tokens";
import { DEVICE_COOKIE, DEVICE_COOKIE_MAX_AGE } from "@/server/services/auth/device";
import { connectDb } from "@/lib/db/connect";
import { EVENT_TYPES, recordEvent } from "@/server/services/campaign";

export const runtime = "nodejs";

const ANON_COOKIE = DEVICE_COOKIE;
const body = z.object({
  slug: z.string().min(1).max(64),
  type: z.enum(EVENT_TYPES),
  source: z.string().max(32).default("other"),
});

export const POST = handle(async (requestId, req: Request) => {
  assertSameOrigin(req);
  rateLimit(`events:${getClientIp(req)}`, 1200, 60_000);
  const input = body.parse(await req.json());
  await connectDb();
  const jar = await cookies();
  const existing = jar.get(ANON_COOKIE)?.value;
  const anonymousSession = existing ?? newToken(16);
  await recordEvent({ ...input, anonymousSession });
  const res = ok({ recorded: true }, requestId);
  if (!existing) {
    res.cookies.set(ANON_COOKIE, anonymousSession, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: DEVICE_COOKIE_MAX_AGE,
    });
  }
  return res;
});
