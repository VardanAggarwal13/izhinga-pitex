import { adminPage } from "@/lib/auth/admin-page";
import { Campaign, StaffUser } from "@/server/models";
import { EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import { ExportForm } from "@/components/admin/ExportForm";

export const dynamic = "force-dynamic";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { selected } = await adminPage(searchParams);
  if (!selected) return <EmptyState>No campaign yet.</EmptyState>;
  const [campaign, staff] = await Promise.all([Campaign.findById(selected.id).select("sources"), StaffUser.find({ active: true }).select("name email").sort({ name: 1 })]);
  return (
    <>
      <PageHeader title="Reports" description="Exports use the same filters and IST day boundaries as the dashboard, so the numbers match." />
      <Panel>
        <ExportForm
          campaignId={selected.id}
          sources={(campaign?.sources as string[]) ?? []}
          staff={staff.map((s) => ({ id: String(s._id), name: s.name ?? s.email }))}
        />
        <p className="mt-4 text-xs text-slate-500">Cells that start with = + - or @ are prefixed with an apostrophe so spreadsheets never run them as formulas.</p>
      </Panel>
    </>
  );
}
