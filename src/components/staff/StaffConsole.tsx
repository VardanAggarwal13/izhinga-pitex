"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { api, ApiError, formatIst } from "@/lib/client/api";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import type { ParticipantRow } from "@/server/services/admin-participants";
import type { ClaimInfo } from "@/server/services/claims";
import { Badge, btnGhost, btnPrimary, fieldClass, Panel } from "@/components/admin/ui";
import { QrScanner } from "./QrScanner";

const label = (k: string) => REWARD_LABELS.find((r) => r.key === k)?.label ?? k;

function CheckIn({ campaignId }: { campaignId: string }) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<ParticipantRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const p = new URLSearchParams({ campaignId, ...(q.trim() ? { q: q.trim() } : { waiting: "1" }) });
      setItems((await api<{ items: ParticipantRow[] }>(`/api/staff/participants?${p}`)).items);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load.");
    }
  }, [campaignId, q]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    const poll = q.trim() ? undefined : setInterval(load, 8000); // queue refreshes by itself
    return () => {
      clearTimeout(t);
      if (poll) clearInterval(poll);
    };
  }, [load, q]);

  async function confirm(id: string) {
    setBusyId(id);
    try {
      await api("/api/staff/check-in", { json: { participantId: id } });
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not check in.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Panel title="Check-in">
      <label className="text-sm font-semibold">
        Find a participant
        <input className={fieldClass} placeholder="Name, mobile or email" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <p className="mb-2 mt-2 text-xs text-slate-500">{q.trim() ? "Search results" : "Waiting for check-in (updates automatically)"}</p>
      {error ? <p role="alert" className="mb-2 text-sm text-[#a0073f]">{error}</p> : null}
      {items.length === 0 ? <p className="rounded-xl bg-[#f5f8fc] p-4 text-center text-sm text-slate-500">{q.trim() ? "No one matches." : "No one is waiting."}</p> : null}
      <ul>
        {items.map((p) => (
          <li key={p.id} className="flex flex-col gap-2.5 border-b border-[#edf1f6] py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{p.name}</div>
              <div className="truncate font-mono text-xs text-slate-500">{p.maskedContact}</div>
            </div>
            {p.eligible ? (
              <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-[#167b63]"><CheckCircle2 size={18} /> Checked in</span>
            ) : (
              <button type="button" className={`${btnPrimary} w-full shrink-0 sm:w-auto`} disabled={busyId === p.id} onClick={() => confirm(p.id)}>
                {busyId === p.id ? "Checking in…" : "Confirm participation"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Redeem({ campaignId }: { campaignId: string }) {
  const [code, setCode] = useState("");
  const [claim, setClaim] = useState<ClaimInfo | null>(null);
  const [result, setResult] = useState<{ tone: "good" | "warn" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function lookup(raw: string) {
    setResult(null);
    setClaim(null);
    const token = raw.trim();
    if (!token) return;
    setBusy(true);
    try {
      setClaim(await api<ClaimInfo>("/api/staff/claims/lookup", { json: { campaignId, token } }));
    } catch (e) {
      setResult({ tone: "bad", text: e instanceof ApiError ? e.message : "Could not check that code." });
    } finally {
      setBusy(false);
    }
  }

  async function redeem() {
    if (!claim) return;
    setBusy(true);
    try {
      const r = await api<{ status: string }>("/api/staff/claims/redeem", { json: { token: code.trim() || claim.displayCode, campaignId } });
      setResult(r.status === "redeemed" ? { tone: "good", text: "Reward marked as claimed. Hand it over." } : { tone: "warn", text: "Already claimed earlier. Do not hand over again." });
      setClaim(null);
      setCode("");
    } catch (e) {
      setResult({ tone: "bad", text: e instanceof ApiError ? e.message : "Could not redeem." });
    } finally {
      setBusy(false);
    }
  }

  const tones = { good: "bg-[#e3f6ee] text-[#167b63]", warn: "bg-[#fff6e5] text-[#8a5a00]", bad: "bg-[#fdecf3] text-[#a0073f]" } as const;
  const digital = claim && (claim.type === "COUPON" || claim.type === "MILES");

  return (
    <Panel title="Redeem a reward">
      <QrScanner onCode={(c) => { setCode(c); lookup(c); }} />
      <form className="mt-3 flex items-stretch gap-2" onSubmit={(e) => { e.preventDefault(); lookup(code); }}>
        <input className={`${fieldClass} !mt-0 min-w-0 flex-1`} placeholder="Type the claim code" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Claim code" autoCapitalize="characters" />
        <button type="submit" className={btnGhost} disabled={busy}>Check</button>
      </form>

      {claim ? (
        <div className="mt-4 rounded-xl border border-[#e4eaf2] p-4">
          <p className="text-lg font-bold">{label(claim.type)}</p>
          <p className="text-sm text-slate-600">For {claim.participantName || "participant"} · <span className="font-mono">{claim.displayCode}</span></p>
          <p className="mt-1 text-sm">Status: <Badge tone={claim.status === "pending" ? "info" : claim.status === "claimed" ? "good" : "bad"}>{claim.status}</Badge>{claim.expiresAt ? <span className="ml-2 text-xs text-slate-500">valid until {formatIst(claim.expiresAt)} IST</span> : null}</p>
          {digital ? <p className="mt-2 text-sm text-slate-600">This reward is issued digitally; nothing to hand over.</p> : null}
          {!digital && claim.status === "claimed" ? <p className="mt-2 text-sm font-medium text-[#8a5a00]">Already claimed earlier. Do not hand over again.</p> : null}
          {!digital && claim.status === "expired" ? <p className="mt-2 text-sm font-medium text-[#a0073f]">This reward has expired and cannot be redeemed.</p> : null}
          {claim.status === "pending" && !digital ? (
            <button type="button" className={`${btnPrimary} mt-3 w-full`} disabled={busy} onClick={redeem}>
              {busy ? "Marking claimed…" : "I have handed over the reward: mark claimed"}
            </button>
          ) : null}
        </div>
      ) : null}
      {result ? <p role="status" className={`mt-4 rounded-xl p-3 text-sm font-semibold ${tones[result.tone]}`}>{result.text}</p> : null}
    </Panel>
  );
}

export function StaffConsole({ campaignId }: { campaignId: string }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <CheckIn campaignId={campaignId} />
      <Redeem campaignId={campaignId} />
    </div>
  );
}
