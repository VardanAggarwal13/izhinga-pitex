import { getCampaignScope, requireStaffPage } from "@/lib/auth/pages";

/** Shared preamble for admin pages: signed-in admin + the campaign selected by ?c=. */
export async function adminPage(searchParams: Promise<{ c?: string; q?: string; page?: string; attempt?: string; status?: string; view?: string }>) {
  const sp = await searchParams;
  const ctx = await requireStaffPage(["admin"]);
  const { selected, campaigns } = await getCampaignScope(ctx, sp.c);
  return { ctx, selected, campaigns, sp, page: Math.max(1, Number(sp.page) || 1) };
}
