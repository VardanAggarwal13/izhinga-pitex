import { cookies } from "next/headers";
import { assertSameOrigin, handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { logoutStaff, STAFF_COOKIE } from "@/server/services/auth/staff";

export const runtime = "nodejs";

export const POST = handle(async (requestId, req: Request) => {
  assertSameOrigin(req);
  await connectDb();
  const jar = await cookies();
  await logoutStaff(jar.get(STAFF_COOKIE)?.value ?? "");
  const res = ok({ signedOut: true }, requestId);
  res.cookies.delete(STAFF_COOKIE);
  return res;
});
