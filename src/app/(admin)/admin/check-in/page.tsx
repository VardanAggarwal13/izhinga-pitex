import { getCampaignScope, requireStaffPage } from "@/lib/auth/pages";
import { StaffConsole } from "@/components/staff/StaffConsole";
import { Badge, EmptyState, PageHeader } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function StallDeskPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const ctx = await requireStaffPage(["admin"]);
  const { c } = await searchParams;
  const { selected } = await getCampaignScope(ctx, c);
  if (!selected) return <EmptyState>No campaign yet.</EmptyState>;
  return (
    <>
      <PageHeader title="Stall desk" description="Check people in and hand over their gifts." action={<Badge tone={selected.status === "live" ? "good" : "warn"}>{selected.status}</Badge>} />
      <StaffConsole campaignId={selected.id} />
    </>
  );
}
