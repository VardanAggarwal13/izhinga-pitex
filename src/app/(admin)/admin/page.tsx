import { getAdminSession, getCampaignScope } from "@/lib/auth/pages";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { getOverview } from "@/server/services/metrics";
import { getReadiness } from "@/server/services/readiness";
import { EmptyState, PageHeader } from "@/components/admin/ui";
import { OverviewClient } from "@/components/admin/OverviewClient";
import { Campaign, StaffUser } from "@/server/models";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const session = await getAdminSession();
  if (session.kind === "login") return <AdminLogin />;
  const ctx = session.ctx;
  const { c } = await searchParams;
  const { selected } = await getCampaignScope(ctx, c);
  if (!selected) {
    return (
      <>
        <PageHeader title="Campaign overview" />
        <EmptyState>No campaign yet. Run the seed script or create one under Campaigns.</EmptyState>
      </>
    );
  }
  const [initial, readiness, campaign, staff] = await Promise.all([
    getOverview({ campaignId: selected.id }),
    getReadiness(selected.id),
    Campaign.findById(selected.id).select("sources"),
    StaffUser.find({ active: true }).select("name email").sort({ name: 1 }),
  ]);
  return (
    <>
      <PageHeader title="Campaign overview" description={`${selected.title} · ${selected.status}`} />
      <OverviewClient
        campaignId={selected.id}
        initial={initial}
        readiness={readiness.items}
        sources={(campaign?.sources as string[]) ?? []}
        staff={staff.map((s) => ({ id: String(s._id), name: s.name ?? s.email }))}
      />
    </>
  );
}
