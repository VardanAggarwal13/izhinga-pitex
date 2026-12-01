import { adminPage } from "@/lib/auth/admin-page";
import { formatIst } from "@/lib/client/api";
import { listAudit } from "@/server/services/audit";
import { DataTable, PageHeader, Panel } from "@/components/admin/ui";
import { Pager } from "@/components/admin/Pager";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 50;

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ c?: string; page?: string }> }) {
  const { selected, page } = await adminPage(searchParams);
  const { items, total } = await listAudit({ page, pageSize: PAGE_SIZE });
  return (
    <>
      <PageHeader title="Audit logs" description="Every change and sensitive view, newest first. Personal data and secrets are redacted before they are stored." />
      <Panel>
        <DataTable
          columns={["When (IST)", "Action", "Entity", "Details"]}
          empty="No activity recorded yet."
          rows={items.map((a) => [
            formatIst(a.createdAt),
            <code key="a" className="text-xs">{a.action}</code>,
            a.entity ? `${a.entity}${a.entityId ? ` · ${a.entityId.slice(-6)}` : ""}` : "—",
            <span key="d" className="block max-w-[420px] overflow-hidden text-ellipsis text-xs text-slate-600">{a.diff ? JSON.stringify(a.diff) : "—"}</span>,
          ])}
        />
        <Pager basePath="/admin/audit" params={{ c: selected?.id }} page={page} pageSize={PAGE_SIZE} total={total} />
      </Panel>
    </>
  );
}
