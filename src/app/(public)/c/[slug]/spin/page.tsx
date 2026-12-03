"use client";

import { campaignBase } from "@/lib/client/paths";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Layers, RefreshCw, Sparkles as SparkleIcon, Ticket } from "lucide-react";
import { api, apiShared, ApiError, forgetShared, peekShared } from "@/lib/client/api";
import type { ParticipantState } from "@/server/services/participant";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { GhostButton, Notice, Shell } from "@/components/customer/ui";
import { Wheel } from "@/components/customer/Wheel";
import { Sparkles } from "@/components/customer/art";

type SpinResponse = { spinId: string; outcome: string; claimId: string | null; replay: boolean };

/** One idempotency key per participant session: a retry after a network failure replays the same spin. */
function idempotencyKey(participantId: string): string {
  const key = `pitex-spin-key-${participantId}`;
  try {
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const k = crypto.randomUUID();
    sessionStorage.setItem(key, k);
    return k;
  } catch {
    return crypto.randomUUID();
  }
}

export default function SpinPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [me, setMe] = useState<ParticipantState | null>(() => peekShared<ParticipantState>("/api/me", 5 * 60_000));
  const [outcome, setOutcome] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; retry: boolean } | null>(null);
  const [announce, setAnnounce] = useState("");

  const loadMe = useCallback(
    (fresh = false) => {
      setError(null);
      const req = fresh ? api<ParticipantState>("/api/me") : apiShared<ParticipantState>("/api/me", 4000);
      req
        .then((s) => {
          if (s.spins.length > 0) router.replace(`${campaignBase(slug)}/reward`);
          else if (!s.participant.eligible) router.replace(`${campaignBase(slug)}/activities`);
          else setMe(s);
        })
        .catch((e) => {
          if (e instanceof ApiError && e.status === 401) router.replace(`${campaignBase(slug)}/register`);
          else setError({ text: e instanceof ApiError ? e.message : "Could not load your spin status. Check your connection.", retry: true });
        });
    },
    [slug, router],
  );

  useEffect(() => {
    router.prefetch(`${campaignBase(slug)}/reward`);
    const t = setTimeout(() => loadMe(false), 0);
    return () => clearTimeout(t);
  }, [slug, router, loadMe]);

  async function spin() {
    if (!me) return;
    setError(null);
    setBusy(true);
    try {
      const r = await api<SpinResponse>("/api/spins", { json: { attempt: 1, idempotencyKey: idempotencyKey(me.participant.id) } });
      forgetShared("/api/me");
      void apiShared<ParticipantState>("/api/me", 6000).catch(() => undefined);
      if (r.claimId) void apiShared(`/api/rewards/${r.claimId}`, 6000).catch(() => undefined);
      const label = REWARD_LABELS.find((x) => x.key === r.outcome)?.label ?? r.outcome;
      setAnnounce(`Your result: ${label}`);
      setOutcome(r.outcome);
    } catch (e) {
      setBusy(false);
      if (!(e instanceof ApiError)) return setError({ text: "Something went wrong. Tap Spin Now to try again.", retry: true });
      if (e.status === 401) return router.replace(`${campaignBase(slug)}/register`);
      if (e.code === "NOT_ELIGIBLE") return router.replace(`${campaignBase(slug)}/activities`);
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
      title={<span className="text-[clamp(2.2rem,11vw,2.8rem)] font-extrabold tracking-[-0.04em] lg:text-[clamp(3rem,4.6vw,4.4rem)]">Spin to <span className="grad-text">Win!</span></span>}
      subtitle="Your luck, your spin, your reward! Get ready to unlock exciting surprises with iZhinga."
      hero={
        <div className="relative mt-4 lg:mt-0 lg:rounded-[2.2rem] lg:bg-white/45 lg:px-6 lg:py-7 lg:shadow-[0_24px_60px_-34px_rgba(76,56,180,0.45),inset_0_1px_0_rgba(255,255,255,0.9),0_0_0_1px_rgba(255,255,255,0.7)] lg:backdrop-blur-md">
          <div className="hero-glow" aria-hidden="true" style={{ opacity: 0.55 }} />
          <Sparkles />
          <div className="relative">
            <Wheel outcome={outcome} spinRequested={busy} onDone={() => router.push(`${campaignBase(slug)}/reward`)} large onSpin={spin} spinDisabled={busy || !me} />
          </div>
        </div>
      }
    >
      <div className="lg:max-w-[34rem]">
      <button type="button" onClick={spin} disabled={busy || !me} className="btn-cta block w-full text-lg disabled:cursor-wait disabled:opacity-70">
        <span className="inline-flex items-center justify-center gap-2.5">
          <RefreshCw size={21} aria-hidden="true" className={busy ? "animate-spin" : ""} /> {busy ? "Spinning…" : loading ? "Preparing…" : "Spin Now"}
        </span>
      </button>
      <p className="mt-4 text-center text-xs leading-relaxed text-body">
        Your reward is assigned by the system when you spin and cannot be changed. Rewards are subject to campaign allocation and availability.
      </p>
      <ul className="mt-5 grid grid-cols-3 gap-2 sm:gap-2.5" aria-label="How it works">
        {[
          { Icon: Ticket, text: "1 spin per participant" },
          { Icon: Layers, text: "Rewards credited to iZhinga application account" },
          { Icon: SparkleIcon, text: "Instant result" },
        ].map(({ Icon, text }) => (
          <li key={text} className="flex min-h-[3.2rem] flex-col items-center justify-center gap-1 rounded-2xl bg-white/60 px-2 py-2 text-center text-[0.75rem] font-bold leading-tight text-navy sm:flex-row sm:gap-2.5 sm:px-3.5 sm:text-left sm:text-[0.8125rem] shadow-[0_0_0_1px_rgba(124,92,255,0.22)] backdrop-blur-sm">
            <Icon size={22} className="shrink-0 text-brand-purple" aria-hidden="true" /> <span>{text}</span>
          </li>
        ))}
      </ul>
      </div>
      <p className="sr-only" aria-live="assertive">
        {announce}
      </p>
      {error ? (
        <div className="mt-4 space-y-2">
          <Notice tone="error">{error.text}</Notice>
          {!me && error.retry ? (
            <GhostButton type="button" onClick={() => loadMe(true)}>
              Reload spin status
            </GhostButton>
          ) : null}
        </div>
      ) : null}
    </Shell>
  );
}
