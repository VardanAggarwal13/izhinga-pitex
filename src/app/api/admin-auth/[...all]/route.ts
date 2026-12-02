import { getAdminAuth } from "@/lib/auth/better-auth";

export const runtime = "nodejs";

/** better-auth's own endpoints for the admin dashboard (sign-in, sign-out, session). */
async function handler(req: Request) {
  return (await getAdminAuth()).handler(req);
}
export { handler as GET, handler as POST };
