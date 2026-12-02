import { CheckCircle2, Gift, Sparkles, Users } from "lucide-react";
import { adminPage } from "@/lib/auth/admin-page";
import { participantQuery, toFilters } from "@/lib/validation/participant-filters";
import { listParticipants, participantSources, participantTotals } from "@/server/services/admin-participants";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { btnGhost, btnPrimary, EmptyState, fieldClass, KpiCard, PageHeader, Panel } from "@/components/admin/ui";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { ExportCsvButton } from "@/components/admin/ExportCsvButton";
import { Pager } from "@/components/admin/Pager";
import { ParticipantsTable } from "@/components/admin/ParticipantsTable";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 25;

const STATUS_LABELS = [
  ["checked_in", "Checked in"],
  ["waiting", "Not checked in"],
  ["spun", "Has spun"],
  ["not_spun", "Not spun yet"],
] as const;
const CLAIM_LABELS = [
  ["pending", "Claim pending"],
  ["claimed", "Claimed"],
  ["expired", "Claim expired"],
] as const;

type SP = { c?: string; q?: string; page?: string; status?: string; outcome?: string; claim?: string; source?: string; from?: string; to?: string };

export default async function ParticipantsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const { selected, sp, page } = await adminPage(searchParams);
  if (!selected) return <EmptyState>No campaign yet.</EmptyState>;
  const s = sp as SP;
  // Ignore a hand-edited bad filter rather than failing the page.
  const parsed = participantQuery.safeParse({ q: s.q, status: s.status, outcome: s.outcome, claim: s.claim, source: s.source, from: s.from, to: s.to });
  const query = parsed.success ? parsed.data : {};
  const [{ items, total }, totals, sources] = await Promise.all([
    listParticipants({ ...toFilters(selected.id, query), page, pageSize: PAGE_SIZE }),
    participantTotals(selected.id),
    participantSources(selected.id),
  ]);
  const active = Object.entries(query).filter(([, v]) => v).map(([k, v]): [string, string] => [k, String(v)]);
  const exportQuery = new URLSearchParams([["campaignId", selected.id], ...active]).toString();
  const keep = { c: selected.id, ...Object.fromEntries(active) };
  const label = "block text-xs font-semibold text-body";
  const field = `${fieldClass} !mt-1 !min-h-10`;

  return (
    <>
      <PageHeader title="Participants" description="Everyone who registered, what they won and whether they have claimed it. Contacts are masked until you open a person and reveal them." action={<AutoRefresh />} />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Registered" value={totals.registered.toLocaleString("en-IN")} icon={<Users size={20} />} tone="blue" />
        <KpiCard label="Checked in" value={totals.checkedIn.toLocaleString("en-IN")} icon={<CheckCircle2 size={20} />} tone="teal" />
        <KpiCard label="Spun the wheel" value={totals.spun.toLocaleString("en-IN")} icon={<Sparkles size={20} />} tone="violet" />
        <KpiCard label="People who claimed" value={totals.claimed.toLocaleString("en-IN")} icon={<Gift size={20} />} tone="pink" />
      </div>
      <Panel>
        <form method="get" action="/admin/participants" role="search" className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          <input type="hidden" name="c" value={selected.id} />
          <label className={`col-span-2 ${label}`}>Search<input name="q" defaultValue={query.q} maxLength={80} placeholder="Name, mobile or email" className={field} /></label>
          <label className={label}>Status
            <select name="status" defaultValue={query.status ?? ""} className={field}><option value="">All</option>{STATUS_LABELS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          </label>
          <label className={label}>Prize won
            <select name="outcome" defaultValue={query.outcome ?? ""} className={field}><option value="">All</option>{REWARD_LABELS.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}</select>
          </label>
          <label className={label}>Claim
            <select name="claim" defaultValue={query.claim ?? ""} className={field}><option value="">All</option>{CLAIM_LABELS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          </label>
          <label className={label}>Source
            <select name="source" defaultValue={query.source ?? ""} className={field}><option value="">All</option>{sources.map((x) => <option key={x} value={x}>{x}</option>)}</select>
          </label>
          <label className={label}>Registered from<input type="date" name="from" defaultValue={query.from} className={field} /></label>
          <label className={label}>to<input type="date" name="to" defaultValue={query.to} className={field} /></label>
          <div className="col-span-2 flex items-center gap-2 md:col-span-4">
            <button className={`${btnPrimary} !min-h-10`}>Apply</button>
            {active.length > 0 ? <a href={`/admin/participants?c=${selected.id}`} className={`${btnGhost} !min-h-10 inline-flex items-center`}>Clear</a> : null}
          </div>
        </form>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-body"><strong className="text-navy">{total.toLocaleString("en-IN")}</strong> {total === 1 ? "person" : "people"}{active.length > 0 ? " match" : ""}</p>
          <ExportCsvButton query={exportQuery} total={total} />
        </div>
        <ParticipantsTable items={items} empty={active.length > 0 ? "No one matches these filters." : "No one has registered yet."} />
        <Pager basePath="/admin/participants" params={keep} page={page} pageSize={PAGE_SIZE} total={total} />
      </Panel>
    </>
  );
}
