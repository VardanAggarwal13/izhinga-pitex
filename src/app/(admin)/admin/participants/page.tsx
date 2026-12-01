import { adminPage } from "@/lib/auth/admin-page";
import { formatIst } from "@/lib/client/api";
import { listParticipants } from "@/server/services/admin-participants";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { Badge, DataTable, EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import { Pager } from "@/components/admin/Pager";
import { RevealPhone } from "@/components/admin/RevealPhone";
import { SearchBox } from "@/components/admin/SearchBox";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 25;

export default async function ParticipantsPage({ searchParams }: { searchParams: Promise<{ c?: string; q?: string; page?: string }> }) {
  const { selected, sp, page } = await adminPage(searchParams);
  if (!selected) return <EmptyState>No campaign yet.</EmptyState>;
  const { items, total } = await listParticipants({ campaignId: selected.id, q: sp.q, page, pageSize: PAGE_SIZE });
  return (
    <>
      <PageHeader title="Participants" description="Phone numbers are masked. Revealing a number is recorded in the audit log." />
      <Panel>
        <SearchBox action="/admin/participants" campaignId={selected.id} q={sp.q} placeholder="Search by name or mobile number" />
        <DataTable
          columns={["Name", "Contact", "Registered (IST)", "Source", "Check-in", "First spin"]}
          empty={sp.q ? "No participants match your search." : "No participants yet."}
          rows={items.map((p) => [
            p.name,
            <RevealPhone key={p.id} participantId={p.id} masked={p.maskedContact} />,
            formatIst(p.registeredAt),
            p.source ?? "—",
            p.eligible ? <Badge tone="good">Checked in</Badge> : <Badge>Waiting</Badge>,
            p.outcome ? REWARD_LABELS.find((r) => r.key === p.outcome)?.label : "—",
          ])}
        />
        <Pager basePath="/admin/participants" params={{ c: selected.id, q: sp.q }} page={page} pageSize={PAGE_SIZE} total={total} />
      </Panel>
    </>
  );
}
