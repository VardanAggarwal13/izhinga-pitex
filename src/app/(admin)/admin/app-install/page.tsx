import { adminPage } from "@/lib/auth/admin-page";
import { formatIst } from "@/lib/client/api";
import { LINK_PATH, getAppLinkStats } from "@/server/services/app-link";
import { Badge, DataTable, EmptyState, KpiCard, PageHeader, Panel } from "@/components/admin/ui";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { AppLinkBuilder } from "@/components/admin/AppLinkBuilder";

export const dynamic = "force-dynamic";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://izhinga.travel";
const DEVICE = { android: "Android", ios: "iPhone / iPad", desktop: "Computer" } as const;

export default async function AppInstallPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { selected } = await adminPage(searchParams);
  if (!selected) return <EmptyState>No campaign yet.</EmptyState>;
  const s = await getAppLinkStats(selected.id);
  const top = Math.max(1, ...s.byDay.map((d) => d.clicks));

  return (
    <>
      <PageHeader
        title="App install"
        description="People who followed the iZhinga app link and were sent to Google Play. This counts link visits. Google does not tell us who actually installed the app."
        action={<AutoRefresh />}
      />

      <Panel title="Your tracking link">
        <AppLinkBuilder base={`${SITE}${LINK_PATH}`} />
        <p className="mt-3 text-xs text-body">Anyone who opens the link goes straight to the iZhinga app on Google Play. Link previews and bots are not counted.</p>
      </Panel>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total redirects" value={s.total} hint="Every time the link was opened by a person" />
        <KpiCard label="Unique phones" value={s.unique} hint="The same phone counts once" tone="violet" />
        <KpiCard label="Today" value={s.today} hint="Since midnight, India time" tone="pink" />
        <KpiCard label="Last 7 days" value={s.last7} hint="Including today" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Last 7 days">
          <div className="space-y-2.5">
            {s.byDay.map((d) => (
              <div key={d.day}>
                <div className="flex justify-between text-xs">
                  <span>{formatIst(`${d.day}T00:00:00+05:30`).split(",")[0]}</span>
                  <b>{d.clicks}</b>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded bg-line">
                  <i className="block h-full rounded bg-gradient-to-r from-brand-sky to-brand-blue" style={{ width: `${(d.clicks / top) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Device">
          <DataTable columns={["Device", "Redirects"]} empty="No visits yet." rows={s.byDevice.map((d) => [DEVICE[d.device as keyof typeof DEVICE] ?? d.device, d.clicks])} />
        </Panel>
      </div>

      <Panel title="By link (team member)" className="mt-4">
        <DataTable
          columns={["Link", "Redirects", "Unique phones", "Last visit (IST)"]}
          empty="No visits yet. Share the link above and they will appear here."
          rows={s.bySource.map((x) => [<Badge key="s" tone={x.source === "direct" ? "neutral" : "info"}>{x.source}</Badge>, x.clicks, x.unique, formatIst(x.last) || "—"])}
        />
      </Panel>

      <Panel title="Latest visits" className="mt-4">
        <DataTable columns={["Time (IST)", "Link", "Device"]} empty="No visits yet." rows={s.recent.map((r) => [formatIst(r.at) || "—", r.source, DEVICE[r.device as keyof typeof DEVICE] ?? r.device])} />
      </Panel>
    </>
  );
}
