import Link from "next/link";
import { adminPage } from "@/lib/auth/admin-page";
import { formatIst } from "@/lib/client/api";
import { listSpins } from "@/server/services/admin-spins";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { Badge, DataTable, EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { Pager } from "@/components/admin/Pager";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 25;

export default async function SpinsPage({ searchParams }: { searchParams: Promise<{ c?: string; page?: string; attempt?: string }> }) {
  const { selected, sp, page } = await adminPage(searchParams);
  if (!selected) return <EmptyState>No campaign yet.</EmptyState>;
  const attempt = sp.attempt === "1" ? 1 : sp.attempt === "2" ? 2 : undefined;
  const { items, total } = await listSpins({ campaignId: selected.id, attempt, page, pageSize: PAGE_SIZE });
  const tab = (label: string, value?: string) => (
    <Link
      href={`/admin/spins?c=${selected.id}${value ? `&attempt=${value}` : ""}`}
      className={`min-h-11 rounded-lg px-4 py-2.5 text-sm ${sp.attempt === value || (!sp.attempt && !value) ? "bg-blue-tint font-bold text-brand-blue" : "text-body"}`}
    >
      {label}
    </Link>
  );
  return (
    <>
      <PageHeader title="Spin history" description="Read-only. Outcomes are assigned by the server and cannot be changed by anyone." action={<AutoRefresh />} />
      <Panel>
        <div className="mb-3 flex flex-wrap gap-1 [&>a]:whitespace-nowrap">{tab("All")}{tab("First spins", "1")}{tab("Bonus spins", "2")}</div>
        <DataTable
          columns={["When (IST)", "Participant", "Mobile", "Spin", "Outcome", "Claim"]}
          rows={items.map((s) => [
            formatIst(s.createdAt),
            s.participant,
            s.maskedContact,
            s.attempt === 1 ? "First" : "Bonus",
            REWARD_LABELS.find((r) => r.key === s.outcome)?.label ?? s.outcome,
            s.claimStatus ? <Badge key={s.id} tone={s.claimStatus === "claimed" ? "good" : "info"}>{s.claimStatus}</Badge> : "—",
          ])}
        />
        <Pager basePath="/admin/spins" params={{ c: selected.id, attempt: sp.attempt }} page={page} pageSize={PAGE_SIZE} total={total} />
      </Panel>
    </>
  );
}
