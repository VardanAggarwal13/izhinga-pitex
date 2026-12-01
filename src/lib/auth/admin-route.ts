import { assertSameOrigin, handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { requireStaff } from "@/lib/auth/server";
import type { Role } from "@/lib/permissions";
import type { StaffContext } from "@/server/services/auth/staff";
import type { AuditActor } from "@/server/services/audit";

type Args<P> = { ctx: StaffContext; actor: AuditActor; req: Request; requestId: string; params: P };

/**
 * Wrap an admin-only API route: origin check on mutations, DB connection, admin role (with MFA) and
 * the standard response envelope. `fn` returns the `data` payload.
 */
function routeFor<P>(roles: Role[], fn: (a: Args<P>) => Promise<unknown>) {
  return handle(async (requestId, req: Request, routeCtx?: { params: Promise<P> }) => {
    if (req.method !== "GET") assertSameOrigin(req);
    await connectDb();
    const ctx = await requireStaff(roles);
    const params = (routeCtx?.params ? await routeCtx.params : {}) as P;
    const data = await fn({ ctx, actor: { id: ctx.staffId, label: ctx.email }, req, requestId, params });
    return ok(data, requestId);
  });
}

export function adminRoute<P = Record<string, string>>(fn: (a: Args<P>) => Promise<unknown>) {
  return routeFor<P>(["admin"], fn);
}

/** Same wrapper for stall routes that admins and staff may both call. */
export function staffRoute<P = Record<string, string>>(fn: (a: Args<P>) => Promise<unknown>) {
  return routeFor<P>(["admin", "staff"], fn);
}

export function pageParams(req: Request, defaults = { page: 1, pageSize: 25 }) {
  const u = new URL(req.url).searchParams;
  const page = Math.max(1, Number(u.get("page")) || defaults.page);
  const pageSize = Math.min(100, Math.max(1, Number(u.get("pageSize")) || defaults.pageSize));
  return { page, pageSize, q: u.get("q") ?? undefined, campaignId: u.get("campaignId") ?? "", action: u.get("action") ?? undefined, attempt: u.get("attempt") ?? undefined };
}
