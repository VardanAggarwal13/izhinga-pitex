"use client";

import { campaignBase } from "@/lib/client/paths";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { api, apiShared, ApiError } from "@/lib/client/api";
import type { ParticipantState } from "@/server/services/participant";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { HotButton, Notice, Shell } from "@/components/customer/ui";
import { Wheel } from "@/components/customer/Wheel";
import { Sparkles } from "@/components/customer/art";

type SpinResponse = { spinId: string; outcome: string; claimId: string | null; replay: boolean };
const KEY = "pitex-spin-key";

/** One idempotency key per participant session: a retry after a network failure replays the same spin. */
function idempotencyKey(): string {
  try {
    const existing = sessionStorage.getItem(KEY);
    if (existing) return existing;
    const k = crypto.randomUUID();
    sessionStorage.setItem(KEY, k);
    return k;
  } catch {
    return crypto.randomUUID();
  }
}

export default function SpinPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [me, setMe] = useState<ParticipantState | null>(null);
  const [outcome, setOutcome] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; retry: boolean } | null>(null);
  const [announce, setAnnounce] = useState("");

  useEffect(() => {
    apiShared<ParticipantState>("/api/me")
      .then((s) => {
        if (s.spins.length > 0) router.replace(`${campaignBase(slug)}/reward`);
        else if (!s.participant.eligible) router.replace(`${campaignBase(slug)}/activities`);
        else setMe(s);
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) router.replace(`${campaignBase(slug)}/register`);
        else setError({ text: e.message, retry: true });
      });
  }, [slug, router]);

  async function spin() {
    setError(null);
    setBusy(true);
    try {
      const r = await api<SpinResponse>("/api/spins", { json: { attempt: 1, idempotencyKey: idempotencyKey() } });
      const label = REWARD_LABELS.find((x) => x.key === r.outcome)?.label ?? r.outcome;
      setAnnounce(`Your result: ${label}`);
      setOutcome(r.outcome);
    } catch (e) {
      setBusy(false);
      if (!(e instanceof ApiError)) return setError({ text: "Something went wrong.", retry: true });
      if (e.status === 401) return router.replace(`${campaignBase(slug)}/register`);
      const retry = e.code === "OFFLINE" || e.status === 503;
      const text = retry
        ? "We couldn't reach the server. Tap again to retry. You won't lose or double your spin."
        : e.code === "CAMPAIGN_NOT_LIVE"
          ? "The campaign is paused or has ended. Please see the stall team."
          : e.message;
      setError({ text, retry });
    }
  }

  const loading = !me && !error;

  return (
    <Shell
      step={{ done: 2, current: 3 }}
      title={<span className="grad-text text-[clamp(2.2rem,11vw,2.8rem)] font-black tracking-[-0.04em]">Spin &amp; Win!</span>}
      subtitle="It's your chance to win exciting rewards!"
      hero={
        loading ? null : (
          <div className="relative mt-4">
            <div className="hero-glow" aria-hidden="true" style={{ opacity: 0.55 }} />
            <Sparkles />
            <div className="relative">
              <Wheel outcome={outcome} onDone={() => router.push(`${campaignBase(slug)}/reward`)} large />
            </div>
          </div>
        )
      }
    >
      {loading ? (
        <p aria-live="polite" className="py-6 text-center text-[#4F559B]">Loading…</p>
      ) : (
        <HotButton onClick={spin} disabled={busy || !me} className="!mt-0">
          <RefreshCw size={19} aria-hidden="true" className={busy ? "animate-spin" : ""} /> {busy ? "Spinning…" : "Spin Now"}
        </HotButton>
      )}
      <p className="mt-4 text-center text-xs leading-relaxed text-[#4F559B]">
        Each participant receives one spin, with one reward assigned per participation. Rewards are subject to campaign allocation and availability.
      </p>
      <p className="sr-only" aria-live="assertive">
        {announce}
      </p>
      {error ? (
        <div className="mt-4">
          <Notice tone="error">{error.text}</Notice>
        </div>
      ) : null}
    </Shell>
  );
}
