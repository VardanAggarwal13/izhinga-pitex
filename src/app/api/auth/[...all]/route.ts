import { getVisitorAuth } from "@/lib/auth/better-auth";

export const runtime = "nodejs";

/** better-auth's own endpoints for visitors (session, sign-out). Registration and sign-in go through our /register, /login and /google routes. */
async function handler(req: Request) {
  return (await getVisitorAuth()).handler(req);
}
export { handler as GET, handler as POST };
