"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, Gift, QrCode, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BRAND } from "@/lib/brand";
import { api, formatIst } from "@/lib/client/api";
import { usePolling } from "@/lib/client/usePolling";
import type { OverviewDTO } from "@/server/services/metrics";
import type { ReadinessItem } from "@/server/services/readiness";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { WHEEL_COLORS } from "@/components/customer/ui";
import { Badge, EmptyState, fieldClass, KpiCard, Panel } from "./ui";

const label = (key: string) => REWARD_LABELS.find((r) => r.key === key)?.label ?? key;
const pct = (n: number) => `${n.toFixed(1)}%`;

export function OverviewClient({
  campaignId,
  initial,
  readiness,
  sources,
  staff,
}: {
  campaignId: string;
  initial: OverviewDTO;
  readiness: ReadinessItem[];
  sources: string[];
  staff: { id: string; name: string }[];
}) {
  const [data, setData] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState({ from: "", to: "", source: "", staffId: "" });

  const load = useCallback(async () => {
    const q = new URLSearchParams({ campaignId });
    for (const [k, v] of Object.entries(filters)) if (v) q.set(k, v);
    setRefreshing(true);
    try {
      setData(await api<OverviewDTO>(`/api/admin/overview?${q}`));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not refresh.");
    } finally {
      setRefreshing(false);
    }
  }, [campaignId, filters]);

  const skipInitial = useRef(true);
  // Initial data already comes from the server; refetch only when filters change, and poll while visible.
  useEffect(() => {
    if (skipInitial.current) {
      skipInitial.current = false;
      return;
    }
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [load]);

  usePolling(load, 15_000, true);

  const set = (k: keyof typeof filters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters((f) => ({ ...f, [k]: e.target.value }));

  const funnel = [
    ["QR scans (raw)", data.scans?.raw ?? null],
    ["Distinct sessions", data.scans?.distinctSessions ?? null],
    ["Registrations", data.registrations],
    ["Eligible (checked in)", data.eligible],
    ["First spins", data.firstSpins],
    ["Rewards claimed", data.claims.claimed],
  ] as const;
  const top = Math.max(1, ...funnel.map(([, v]) => v ?? 0));

  return (
    <div>
      <div className="mb-5 grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="block min-w-0 text-xs font-semibold text-navy">
          From (IST)
          <input type="date" value={filters.from} onChange={set("from")} className={fieldClass} />
        </label>
        <label className="block min-w-0 text-xs font-semibold text-navy">
          To (IST)
          <input type="date" value={filters.to} onChange={set("to")} className={fieldClass} />
        </label>
        <label className="block min-w-0 text-xs font-semibold text-navy">
          Source
          <select value={filters.source} onChange={set("source")} className={fieldClass}>
            <option value="">All sources</option>
            {sources.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="block min-w-0 text-xs font-semibold text-navy">
          Team member
          <select value={filters.staffId} onChange={set("staffId")} className={fieldClass}>
            <option value="">All team members</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </label>
        <p className="flex flex-wrap items-center justify-end gap-3 text-xs text-body sm:col-span-2 xl:col-span-4" role="status">
          <span>{error ? <span className="text-danger-ink">Refresh failed: {error}</span> : `Last updated ${formatIst(data.generatedAt)} IST`}</span>
          <button type="button" onClick={load} disabled={refreshing} className="rounded-lg border border-line bg-white px-2.5 py-1 font-semibold text-navy hover:bg-surface disabled:opacity-60">
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard tone="blue" icon={<QrCode size={20} />} label="QR scans" value={data.scans ? data.scans.raw : "—"} hint={data.scans ? `${data.scans.distinctSessions} distinct sessions (not unique people)` : "Not available with a staff filter"} />
        <KpiCard tone="violet" icon={<Users size={20} />} label="Registrations" value={data.registrations} hint="People who signed up" />
        <KpiCard tone="pink" icon={<Gift size={20} />} label="First spins" value={data.firstSpins} hint={`${data.bonusSpins} bonus spins (separate)`} />
        <KpiCard
          tone="teal"
          icon={<Eye size={20} />}
          label="Claim rate"
          value={data.claims.rate === null ? "—" : pct(data.claims.rate * 100)}
          hint={`${data.claims.claimed} claimed · ${data.claims.pending} pending (gift & lucky)`}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Daily registrations and first spins (IST days)">
          {data.daily.length === 0 ? (
            <EmptyState>No activity in this period yet.</EmptyState>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.daily}>
                  <defs>
                    <linearGradient id="gBlue" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={BRAND.sky} /><stop offset="100%" stopColor={BRAND.blue} /></linearGradient>
                    <linearGradient id="gPink" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={BRAND.pink} /><stop offset="100%" stopColor={BRAND.purple} /></linearGradient>
                  </defs>
                  <CartesianGrid stroke={BRAND.line} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: BRAND.body }} tickLine={false} axisLine={{ stroke: BRAND.line }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: BRAND.body }} tickLine={false} axisLine={false} width={30} />
                  <Tooltip cursor={{ fill: BRAND.blueTint }} contentStyle={{ borderRadius: "1rem", border: `1px solid ${BRAND.line}`, color: BRAND.navy, fontSize: "0.8rem" }} />
                  <Bar dataKey="registrations" name="Registrations" fill="url(#gBlue)" radius={[6, 6, 0, 0]} maxBarSize={48} />
                  <Bar dataKey="firstSpins" name="First spins" fill="url(#gPink)" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel title="Engagement funnel">
          {funnel.map(([name, v]) => (
            <div key={name} className="mb-3">
              <div className="flex justify-between text-sm">
                <span>{name}</span>
                <b>{v === null ? "—" : v}</b>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded bg-line">
                <i className="block h-full rounded bg-gradient-to-r from-brand-sky to-brand-blue " style={{ width: `${((v ?? 0) / top) * 100}%` }} />
              </div>
            </div>
          ))}
          <p className="text-xs text-body">A link click is never counted as a follow, install or rating.</p>
        </Panel>

        <Panel title="Reward allocation: first spins only">
          {data.firstSpins === 0 ? (
            <EmptyState>No first spins yet.</EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm tabular-nums">
                <thead>
                  <tr className="text-left text-[11px] uppercase text-body [&>th]:whitespace-nowrap [&>th]:px-2 [&>th]:font-semibold">
                    <th className="py-2 pl-0">Reward</th>
                    <th>Actual</th>
                    <th>Share</th>
                    <th>Target</th>
                    <th>Deviation</th>
                  </tr>
                </thead>
                <tbody>
                  {data.allocation.map((a) => (
                    <tr key={a.outcome} className="border-t border-line [&>td]:whitespace-nowrap [&>td]:px-2">
                      <td className="py-2.5 pl-0">
                        <span style={{ color: WHEEL_COLORS[a.outcome] }} aria-hidden="true">● </span>
                        {label(a.outcome)}
                      </td>
                      <td>{a.actual}</td>
                      <td>{pct(a.actualShare)}</td>
                      <td>{pct(a.targetShare)}</td>
                      <td>{a.deviation === 0 ? "0" : `${a.deviation > 0 ? "+" : ""}${a.deviation.toFixed(1)} pts`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-2 text-xs text-body">Completed batches of 20 match the target exactly; a partial batch can deviate.</p>
        </Panel>

        <Panel title="Campaign readiness">
          <ul>
            {readiness.map((r) => (
              <li key={r.key} className="flex items-center justify-between border-b border-line py-2.5 text-sm last:border-0">
                <span>{r.label}</span>
                <Badge tone={r.ok ? "good" : r.required ? "bad" : "warn"}>{r.ok ? "Ready" : r.required ? "Required" : "Pending"}</Badge>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Stock">
          {data.stock.length === 0 ? (
            <EmptyState>No stock records. Add stock under Rewards &amp; stock.</EmptyState>
          ) : (
            <div className="overflow-x-auto"><table className="w-full min-w-[320px] text-sm tabular-nums">
              <thead>
                <tr className="text-left text-[11px] uppercase text-body [&>th]:px-2 [&>th]:font-semibold"><th className="py-2 pl-0">SKU</th><th>Available</th><th>Reserved</th><th>Fulfilled</th></tr>
              </thead>
              <tbody>
                {data.stock.map((s) => (
                  <tr key={s.sku} className="border-t border-line [&>td]:px-2">
                    <td className="py-2.5 pl-0">{s.label ?? s.sku}{s.available === 0 ? <> <Badge tone="bad">Out</Badge></> : s.available < 10 ? <> <Badge tone="warn">Low</Badge></> : null}</td>
                    <td>{s.available}</td><td>{s.reserved}</td><td>{s.fulfilled}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </Panel>

        <Panel title="Digital rewards (confirmed by integration only)">
          <p className="text-sm">
            Coupons issued <b>{data.coupons.issued}</b> · redeemed <b>{data.coupons.redeemed}</b> · pending <b>{data.coupons.pending}</b> · failed <b>{data.coupons.failed}</b>
          </p>
          <p className="mt-2 text-sm">
            iZ Coins (₹100) credited <b>{data.miles.credited}</b> · pending <b>{data.miles.pending}</b> · failed <b>{data.miles.failed}</b>
          </p>
        </Panel>
      </div>
    </div>
  );
}
