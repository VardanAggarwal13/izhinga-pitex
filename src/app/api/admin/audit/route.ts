import { adminRoute, pageParams } from "@/lib/auth/admin-route";
import { listAudit } from "@/server/services/audit";

export const runtime = "nodejs";

export const GET = adminRoute(async ({ req }) => {
  const p = pageParams(req, { page: 1, pageSize: 50 });
  return listAudit({ page: p.page, pageSize: p.pageSize, action: p.action });
});
