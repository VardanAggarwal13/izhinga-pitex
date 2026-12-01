"use client";

import { useEffect } from "react";
import { api } from "@/lib/client/api";

/** Records one QR scan/view per browser session. Failures are ignored: analytics must never block the visitor. */
export function ScanBeacon({ slug, source }: { slug: string; source: string }) {
  useEffect(() => {
    const key = `pitex-scan-${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* storage unavailable: still record once per mount */
    }
    api("/api/events", { json: { slug, type: "scan", source } }).catch(() => undefined);
  }, [slug, source]);
  return null;
}
