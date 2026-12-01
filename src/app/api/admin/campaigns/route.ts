import { adminRoute } from "@/lib/auth/admin-route";
import { createCampaign } from "@/server/services/campaign-admin";

export const runtime = "nodejs";

export const POST = adminRoute(async ({ req, actor }) => createCampaign(await req.json(), actor));
