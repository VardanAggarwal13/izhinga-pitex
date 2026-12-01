import { cookies } from "next/headers";
import { AppError } from "@/lib/http";
import type { Role } from "@/lib/permissions";
import { authenticateStaff, STAFF_COOKIE, type StaffContext } from "@/server/services/auth/staff";

/** Resolve the signed-in staff member from the cookie, enforcing role (and MFA). Throws AppError 401/403. */
export async function requireStaff(roles: Role[] = ["admin", "staff"]): Promise<StaffContext> {
  const token = (await cookies()).get(STAFF_COOKIE)?.value ?? "";
  return authenticateStaff(token, roles);
}

/** Admins may act in every campaign; staff only in the campaigns they are scoped to. */
export function assertCampaignScope(ctx: StaffContext, campaignId: string): void {
  if (ctx.campaignIds !== "all" && !ctx.campaignIds.includes(String(campaignId))) {
    throw new AppError("FORBIDDEN", "You do not have access to this campaign.", 403);
  }
}
