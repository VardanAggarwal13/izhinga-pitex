import { adminRoute } from "@/lib/auth/admin-route";
import { adjustInventory } from "@/server/services/inventory";

export const runtime = "nodejs";

export const POST = adminRoute(async ({ req, actor }) => adjustInventory({ ...(await req.json()), actor }));
