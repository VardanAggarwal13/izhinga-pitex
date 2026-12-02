import { adminPage } from "@/lib/auth/admin-page";
import { getActivitySummary } from "@/server/services/admin-spins";
import { DataTable, EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import { AutoRefresh } from "@/components/admin/AutoRefresh";

export const dynamic = "force-dynamic";

const NAMES: Record<string, string> = {
  instagram: "Instagram follow",
  facebook: "Facebook follow",
  app: "App download",
  rating: "Google Play rating",
  checkin: "Stall check-in",
};

export default async function ActivitiesPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { selected } = await adminPage(searchParams);
  if (!selected) return <EmptyState>No campaign yet.</EmptyState>;
  const rows = await getActivitySummary(selected.id);
  return (
    <>
      <PageHeader title="Activities" description="Optional promotions never affect the reward. A click is not proof of a follow, install or rating." action={<AutoRefresh />} />
      <Panel>
        <DataTable
          columns={["Activity", "Link clicks", "Self-reported", "Independently verified"]}
          rows={rows.map((r) => [
            NAMES[r.key] ?? r.key,
            r.key === "checkin" ? "—" : r.clicked,
            r.key === "checkin" ? r.selfReported : r.selfReported,
            r.key === "checkin" ? r.verified : "Not verified",
          ])}
        />
        <p className="mt-3 text-xs text-body">Stall check-in is the only independently verified activity (staff confirmation). Self-reported check-ins come from free check-in mode.</p>
      </Panel>
    </>
  );
}
