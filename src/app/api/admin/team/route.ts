import { adminRoute } from "@/lib/auth/admin-route";
import { inviteStaff } from "@/server/services/team";

export const runtime = "nodejs";

export const POST = adminRoute(async ({ req, actor }) => inviteStaff(await req.json(), actor));
