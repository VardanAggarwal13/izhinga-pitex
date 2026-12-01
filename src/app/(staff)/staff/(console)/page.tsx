import { getCampaignScope, requireStaffPage } from "@/lib/auth/pages";
import { StaffConsole } from "@/components/staff/StaffConsole";
import { Badge, EmptyState } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function StaffHome({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const ctx = await requireStaffPage(["admin", "staff"]);
  const { c } = await searchParams;
  const { selected, campaigns } = await getCampaignScope(ctx, c);
  if (!selected) return <EmptyState>You are not assigned to a campaign yet. Ask an admin to add you.</EmptyState>;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <b>{selected.title}</b>
        <Badge tone={selected.status === "live" ? "good" : "warn"}>{selected.status}</Badge>
        {campaigns.length > 1 ? campaigns.filter((x) => x.id !== selected.id).map((x) => <a key={x.id} className="underline" href={`/staff?c=${x.id}`}>Switch to {x.title}</a>) : null}
      </div>
      {selected.status !== "live" ? <p className="mb-4 rounded-xl bg-[#fff6e5] p-3 text-sm text-[#8a5a00]">This campaign is {selected.status}. Participants cannot spin right now.</p> : null}
      <StaffConsole campaignId={selected.id} />
    </>
  );
}
