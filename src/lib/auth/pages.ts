import { redirect } from "next/navigation";
import { connectDb } from "@/lib/db/connect";
import { AppError } from "@/lib/http";
import type { Role } from "@/lib/permissions";
import { Campaign } from "@/server/models";
import type { StaffContext } from "@/server/services/auth/staff";
import { requireStaff } from "./server";

/**
 * For server layouts/pages: returns the staff context or redirects to the login page.
 * There is no middleware; every protected layout calls this.
 */
export async function requireStaffPage(roles: Role[]): Promise<StaffContext> {
  await connectDb();
  try {
    return await requireStaff(roles);
  } catch (e) {
    if (e instanceof AppError && e.code === "MFA_SETUP_REQUIRED") redirect("/staff/login?setup=1");
    if (e instanceof AppError && e.status === 403) redirect("/staff/login?denied=1");
    redirect("/staff/login");
  }
}

export type CampaignOption = { id: string; slug: string; title: string; status: string };

/** Campaigns the signed-in person may see, plus the selected one (?c=<id>, default: first). */
export async function getCampaignScope(ctx: StaffContext, selectedId?: string) {
  const query = ctx.campaignIds === "all" ? {} : { _id: { $in: ctx.campaignIds } };
  const docs = await Campaign.find(query).sort({ createdAt: 1 });
  const campaigns: CampaignOption[] = docs.map((c) => ({ id: String(c._id), slug: c.slug, title: c.title, status: c.status }));
  const selected = campaigns.find((c) => c.id === selectedId) ?? campaigns[0] ?? null;
  return { campaigns, selected };
}
