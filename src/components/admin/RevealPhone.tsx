"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/client/api";
import { btnGhost } from "./ui";

/** Shows the unmasked phone on demand. Each reveal is recorded in the audit log by the server. */
export function RevealPhone({ participantId, masked }: { participantId: string; masked: string }) {
  const [phone, setPhone] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (phone) return <span className="font-mono">{phone}</span>;
  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-mono">{masked}</span>
      <button
        type="button"
        className={`${btnGhost} min-h-9 px-2 text-xs`}
        onClick={async () => {
          try {
            setPhone((await api<{ phone: string }>(`/api/admin/participants/${participantId}`)).phone);
          } catch (e) {
            setErr(e instanceof ApiError ? e.message : "Failed");
          }
        }}
      >
        Reveal (audited)
      </button>
      {err ? <span className="text-xs text-[#a0073f]">{err}</span> : null}
    </span>
  );
}
