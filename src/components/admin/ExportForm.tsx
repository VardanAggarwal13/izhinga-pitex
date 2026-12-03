"use client";

import { useState } from "react";
import { btnPrimary, fieldClass } from "./ui";

export function ExportForm({ campaignId, sources, staff }: { campaignId: string; sources: string[]; staff: { id: string; name: string }[] }) {
  const [v, setV] = useState({ kind: "participants", from: "", to: "", source: "", staffId: "", pii: false });
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setV((s) => ({ ...s, [k]: e.target instanceof HTMLInputElement && e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  function download(e: React.FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams({ campaignId, kind: v.kind });
    for (const k of ["from", "to", "source", "staffId"] as const) if (v[k]) q.set(k, v[k]);
    if (v.pii) q.set("pii", "1");
    const a = document.createElement("a");
    a.href = `/api/admin/reports/export?${q}`;
    a.click();
  }

  return (
    <form onSubmit={download} className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">
        Report
        <select className={fieldClass} value={v.kind} onChange={set("kind")}>
          <option value="participants">Participants (registrations)</option>
          <option value="spins">Spins (first and bonus)</option>
          <option value="claims">Reward claims (gift and lucky)</option>
        </select>
      </label>
      <label className="text-sm font-semibold">
        Source
        <select className={fieldClass} value={v.source} onChange={set("source")}>
          <option value="">All sources</option>
          {sources.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
      <label className="text-sm font-semibold">From (IST date)<input type="date" className={fieldClass} value={v.from} onChange={set("from")} /></label>
      <label className="text-sm font-semibold">To (IST date)<input type="date" className={fieldClass} value={v.to} onChange={set("to")} /></label>
      <label className="text-sm font-semibold">
        Staff member
        <select className={fieldClass} value={v.staffId} onChange={set("staffId")}>
          <option value="">All staff</option>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <div className="sm:col-span-2">
        <label className="flex min-h-11 items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1 size-5" checked={v.pii} onChange={set("pii")} />
          <span>Include full mobile numbers. Personal data: only export when you need it. This is recorded in the audit log.</span>
        </label>
        <button type="submit" className={`${btnPrimary} mt-3`}>Download CSV</button>
      </div>
    </form>
  );
}
