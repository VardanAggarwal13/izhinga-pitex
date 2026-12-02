"use client";

import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { usePolling } from "@/lib/client/usePolling";

/** Keeps server-rendered admin tables up to date while the tab is visible and gives a manual Refresh button. */
export function AutoRefresh({ intervalMs = 30_000 }: { intervalMs?: number }) {
  const router = useRouter();
  usePolling(() => router.refresh(), intervalMs, true);
  return (
    <button
      type="button"
      onClick={() => router.refresh()}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-navy hover:bg-surface"
    >
      <RefreshCw size={13} aria-hidden="true" /> Refresh
    </button>
  );
}
