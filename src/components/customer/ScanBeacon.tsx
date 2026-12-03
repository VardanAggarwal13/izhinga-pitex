"use client";

import { useEffect } from "react";
import { api } from "@/lib/client/api";

/** Records one QR scan/view per browser session. Failures are ignored: analytics must never block the visitor. */
export function ScanBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `pitex-scan-${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* storage unavailable: still record once per mount */
    }
    // Which QR code or poster brought them (?src=stall-a). Read here so the page itself can be static.
    const raw = new URLSearchParams(window.location.search).get("src") ?? "";
    const source = /^[\w-]{1,32}$/.test(raw) ? raw : "other";
    api("/api/events", { json: { slug, type: "scan", source } }).catch(() => undefined);
  }, [slug]);
  return null;
}
