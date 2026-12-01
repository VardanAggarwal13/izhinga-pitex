import mongoose from "mongoose";
import { getCampaignScope, requireStaffPage } from "@/lib/auth/pages";
import { formatIst } from "@/lib/client/api";
import { Claim, Participant } from "@/server/models";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { Badge, DataTable, EmptyState, PageHeader, Panel } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function ClaimsHistory({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const ctx = await requireStaffPage(["admin", "staff"]);
  const { c } = await searchParams;
  const { selected } = await getCampaignScope(ctx, c);
  if (!selected) return <EmptyState>No campaign assigned.</EmptyState>;

  const claims = await Claim.find({ campaignId: new mongoose.Types.ObjectId(selected.id), type: { $in: ["GIFT", "LUCKY"] } })
    .sort({ createdAt: -1 })
    .limit(100);
  const people = new Map((await Participant.find({ _id: { $in: claims.map((x) => x.participantId) } }).select("name")).map((p) => [String(p._id), p.name as string]));
  return (
    <>
      <PageHeader title="Claim history" description="The latest 100 gift and lucky-prize claims." />
      <Panel>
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
      </Panel>
    </>
  );
}
