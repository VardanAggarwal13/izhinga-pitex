import { cache } from "react";
import { redirect } from "next/navigation";
import { connectDb } from "@/lib/db/connect";
import type { Role } from "@/lib/permissions";
import { Campaign } from "@/server/models";
import type { StaffContext } from "@/server/services/auth/staff";
import { requireStaff } from "./server";

const resolveStaffContext = cache(async (): Promise<StaffContext> => {
  await connectDb();
  return requireStaff(["admin"]);
});

/**
 * For server layouts/pages: returns the staff context or redirects to the login page.
 * Deduplicated per SSR request via React cache() so layout + page don't hit MongoDB twice.
 */
export async function requireStaffPage(roles: Role[]): Promise<StaffContext> {
  try {
    const ctx = await resolveStaffContext();
    if (!roles.includes(ctx.role)) redirect("/admin");
    return ctx;
  } catch {
    // Not signed in (or not allowed): /admin shows the sign-in form.
    redirect("/admin");
  }
}

export type AdminSession = { kind: "ok"; ctx: StaffContext } | { kind: "login" };

/**
 * For /admin itself, which shows the sign-in form when nobody is signed in and the dashboard when an admin is.
 * Unlike requireStaffPage it never redirects to /admin (that would loop), it just reports what to show.
 */
export async function getAdminSession(): Promise<AdminSession> {
  try {
    return { kind: "ok", ctx: await resolveStaffContext() };
  } catch {
    return { kind: "login" };
  }
}

export type CampaignOption = { id: string; slug: string; title: string; status: string };

const listScopedCampaigns = cache(async (scopeKey: string): Promise<CampaignOption[]> => {
  await connectDb();
  const query = scopeKey === "all" ? {} : { _id: { $in: scopeKey.split(",").filter(Boolean) } };
  const docs = await Campaign.find(query)
    .select("slug title status")
    .sort({ createdAt: 1 })
    .lean<{ _id: unknown; slug: string; title: string; status: string }[]>();
  return docs.map((c) => ({ id: String(c._id), slug: c.slug, title: c.title, status: c.status }));
});

/** Campaigns the signed-in person may see, plus the selected one (?c=<id>, default: first). */
export async function getCampaignScope(ctx: StaffContext, selectedId?: string) {
  const scopeKey = ctx.campaignIds === "all" ? "all" : ctx.campaignIds.join(",");
  const campaigns = await listScopedCampaigns(scopeKey);
  const selected = campaigns.find((c) => c.id === selectedId) ?? campaigns[0] ?? null;
  return { campaigns, selected };
}
