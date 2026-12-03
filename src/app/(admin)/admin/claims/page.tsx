import mongoose from "mongoose";
import Link from "next/link";
import { adminPage } from "@/lib/auth/admin-page";
import { formatIst } from "@/lib/client/api";
import { Claim, Participant } from "@/server/models";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { fullContact } from "@/server/services/contact";
import { Badge, DataTable, EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import { Pager } from "@/components/admin/Pager";
import { WinnerButton } from "@/components/admin/WinnerButton";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 25;

/** Gifts are claimed automatically when won. Lucky Draw entries wait here until the team confirms the winners. */
const VIEWS = {
  all: { label: "All", match: { type: { $in: ["GIFT", "LUCKY"] } } },
  gifts: { label: "Gifts", match: { type: "GIFT" } },
  lucky: { label: "Lucky Draw entries", match: { type: "LUCKY" } },
  winners: { label: "Confirmed winners", match: { type: "LUCKY", status: "claimed" } },
} as const;
type View = keyof typeof VIEWS;

export default async function ClaimsHistory({ searchParams }: { searchParams: Promise<{ c?: string; page?: string; status?: string; view?: string }> }) {
  const { selected, sp, page } = await adminPage(searchParams);
  if (!selected) return <EmptyState>No campaign assigned.</EmptyState>;

  const view: View = (sp.view ?? "") in VIEWS ? (sp.view as View) : "all";
  const filter = { campaignId: new mongoose.Types.ObjectId(selected.id), ...VIEWS[view].match };
  const [claims, total] = await Promise.all([
    Claim.find(filter)
      .select("participantId displayCode type status createdAt claimedAt")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean<{ _id: unknown; participantId: unknown; displayCode: string; type: string; status: string; createdAt: Date; claimedAt?: Date }[]>(),
    Claim.countDocuments(filter),
  ]);
  const people = new Map(
    (
      await Participant.find({ _id: { $in: claims.map((x) => x.participantId) } })
        .select("name encryptedPhone encryptedEmail")
        .lean<{ _id: unknown; name: string; encryptedPhone?: string; encryptedEmail?: string }[]>()
    ).map((p) => [String(p._id), p]),
  );
  const tab = (key: View) => (
    <Link
      key={key}
      href={`/admin/claims?c=${selected.id}${key === "all" ? "" : `&view=${key}`}`}
      className={`min-h-11 rounded-lg px-4 py-2.5 text-sm ${view === key ? "bg-blue-tint font-bold text-brand-blue" : "text-body"}`}
    >
      {VIEWS[key].label}
    </Link>
  );
  return (
    <>
      <PageHeader title="Gifts and Lucky Draw" description="Gifts are marked as claimed automatically when someone wins them. Lucky Draw entries stay here until you confirm the winners." />
      <Panel>
        <div className="mb-3 flex flex-wrap gap-1 [&>a]:whitespace-nowrap">{(Object.keys(VIEWS) as View[]).map(tab)}</div>
        <DataTable
          columns={["Participant", "Mobile / Email", "Reward", "Status", "Won (IST)", ""]}
          empty="Nothing here yet."
          rows={claims.map((x) => {
            const p = people.get(String(x.participantId));
            const lucky = x.type === "LUCKY";
            return [
              p?.name ?? "—",
              <span key="m" className="select-all font-mono text-[0.8rem]">{p ? fullContact(p) || "—" : "—"}</span>,
              REWARD_LABELS.find((r) => r.key === x.type)?.label ?? x.type,
              lucky ? (
                <Badge key="s" tone={x.status === "claimed" ? "good" : "info"}>{x.status === "claimed" ? "Winner" : "Entered"}</Badge>
              ) : (
                <Badge key="s" tone="good">Claimed</Badge>
              ),
              formatIst(x.createdAt.toISOString()) || "—",
              lucky ? <WinnerButton key="w" claimId={String(x._id)} winner={x.status === "claimed"} /> : "",
            ];
          })}
        />
        <Pager basePath="/admin/claims" params={{ c: selected.id, view: view === "all" ? undefined : view }} page={page} pageSize={PAGE_SIZE} total={total} />
      </Panel>
    </>
  );
}
