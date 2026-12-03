"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { btnPrimary } from "./ui";
import { useToast } from "./Toaster";

/** Downloads the CSV for the filters currently applied, with the real email / mobile number. The server records each export in the audit log. */
export function ExportCsvButton({ query, total }: { query: string; total: number }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/participants/export?${query}&pii=1`, { credentials: "same-origin", cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "The export failed. Please try again.");
      }
      const blob = await res.blob();
      const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? "participants.csv";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.append(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.show(`Exported ${total.toLocaleString("en-IN")} ${total === 1 ? "participant" : "participants"}.`);
    } catch (e) {
      toast.show(e instanceof Error ? e.message : "The export failed. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className={btnPrimary} disabled={busy || total === 0} onClick={run}>
        <Download size={16} aria-hidden="true" className="mr-1.5 inline" />
        {busy ? "Preparing…" : "Export CSV"}
      </button>
    </div>
  );
}
