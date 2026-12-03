import mongoose from "mongoose";
import Link from "next/link";
import { adminPage } from "@/lib/auth/admin-page";
import { formatIst } from "@/lib/client/api";
import { Claim, Participant } from "@/server/models";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { Badge, DataTable, EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import { Pager } from "@/components/admin/Pager";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 25;
const STATUSES = ["pending", "claimed", "expired", "void"];

export default async function ClaimsHistory({ searchParams }: { searchParams: Promise<{ c?: string; page?: string; status?: string }> }) {
  const { selected, sp, page } = await adminPage(searchParams);
  if (!selected) return <EmptyState>No campaign assigned.</EmptyState>;

  const status = STATUSES.includes(sp.status ?? "") ? sp.status : undefined;
  const filter = { campaignId: new mongoose.Types.ObjectId(selected.id), type: { $in: ["GIFT", "LUCKY"] }, ...(status ? { status } : {}) };
  const [claims, total] = await Promise.all([
    Claim.find(filter)
      .select("participantId displayCode type status claimedAt")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean<{ participantId: unknown; displayCode: string; type: string; status: string; claimedAt?: Date }[]>(),
    Claim.countDocuments(filter),
  ]);
  const people = new Map(
    (await Participant.find({ _id: { $in: claims.map((x) => x.participantId) } }).select("name").lean<{ _id: unknown; name: string }[]>()).map((p) => [String(p._id), p.name]),
  );
  const tab = (label: string, value?: string) => (
    <Link
      key={label}
      href={`/admin/claims?c=${selected.id}${value ? `&status=${value}` : ""}`}
      className={`min-h-11 rounded-lg px-4 py-2.5 text-sm ${status === value ? "bg-blue-tint font-bold text-brand-blue" : "text-body"}`}
    >
      {label}
    </Link>
  );
  return (
    <>
      <PageHeader title="Claim history" description="Gift and lucky-prize claims, newest first." />
      <Panel>
        <div className="mb-3 flex flex-wrap gap-1 [&>a]:whitespace-nowrap">{tab("All")}{tab("Pending", "pending")}{tab("Claimed", "claimed")}{tab("Expired", "expired")}</div>
        <DataTable
          columns={["Code", "Participant", "Reward", "Status", "Claimed (IST)"]}
          empty="No claims yet."
          rows={claims.map((x) => [
            <span key="c" className="font-mono">{x.displayCode}</span>,
            people.get(String(x.participantId)) ?? "—",
            REWARD_LABELS.find((r) => r.key === x.type)?.label ?? x.type,
            <Badge key="s" tone={x.status === "claimed" ? "good" : x.status === "pending" ? "info" : "bad"}>{x.status}</Badge>,
            formatIst(x.claimedAt?.toISOString()) || "—",
          ])}
        />
        <Pager basePath="/admin/claims" params={{ c: selected.id, status }} page={page} pageSize={PAGE_SIZE} total={total} />
      </Panel>
    </>
  );
}
