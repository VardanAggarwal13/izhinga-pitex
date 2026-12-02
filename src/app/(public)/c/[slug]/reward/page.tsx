"use client";

import { campaignHome, campaignBase } from "@/lib/client/paths";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import QRCode from "qrcode";
import { Clock, Headset, PartyPopper, ScanLine, Ticket } from "lucide-react";
import { api, apiShared, ApiError, formatIst, peekShared } from "@/lib/client/api";
import type { ParticipantState } from "@/server/services/participant";
import type { PublicCampaign } from "@/server/services/campaign";
import { usePolling } from "@/lib/client/usePolling";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { Card, GhostButton, GradientButton, Notice, Shell, SkeletonCards } from "@/components/customer/ui";
import { GiftArt, RewardArt, Sparkles } from "@/components/customer/art";
import { Confetti } from "@/components/customer/Confetti";
import { REWARD_COPY } from "@/components/customer/rewardCopy";
import { BRAND } from "@/lib/brand";

type Reward = { id: string; type: string; status: string; displayCode: string; expiresAt: string | null; claimedAt: string | null; token?: string };

const labelOf = (key: string) => REWARD_LABELS.find((r) => r.key === key)?.label ?? key;

export default function RewardPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [me, setMe] = useState<ParticipantState | null>(() => peekShared<ParticipantState>("/api/me", 10_000));
  const [campaign, setCampaign] = useState<PublicCampaign | null>(() => peekShared<PublicCampaign>(`/api/campaigns/${slug}`, 120_000));
  const [reward, setReward] = useState<Reward | null>(() => {
    const cachedMe = peekShared<ParticipantState>("/api/me", 10_000);
    const id = cachedMe?.rewards[0]?.id;
    return id ? peekShared<Reward>(`/api/rewards/${id}`, 10_000) : null;
  });
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);

  const loadReward = useCallback(async (id: string, useCache = false) => {
    const r = useCache ? await apiShared<Reward>(`/api/rewards/${id}`, 6000) : await api<Reward>(`/api/rewards/${id}`);
    setReward(r);
    setError(null);
    return r;
  }, []);

  const loadAll = useCallback(
    (fresh = false) => {
      setError(null);
      const req = fresh ? api<ParticipantState>("/api/me") : apiShared<ParticipantState>("/api/me", 6000);
      req
        .then(async (s) => {
          if (s.spins.length === 0) return router.replace(`${campaignBase(slug)}/${s.participant.eligible ? "spin" : "activities"}`);
          setMe(s);
          if (s.rewards[0]) await loadReward(s.rewards[0].id, !fresh);
        })
        .catch((e) => {
          if (e instanceof ApiError && e.status === 401) router.replace(`${campaignBase(slug)}/register`);
          else setError(e instanceof ApiError ? e.message : "Could not load your reward details. Check your connection.");
        });
    },
    [slug, router, loadReward],
  );

  useEffect(() => {
    const t = setTimeout(() => loadAll(false), 0);
    apiShared<PublicCampaign>(`/api/campaigns/${slug}`, 120_000).then(setCampaign).catch(() => undefined);
    return () => clearTimeout(t);
  }, [slug, loadAll]);

  useEffect(() => {
    if (reward?.token) QRCode.toDataURL(reward.token, { margin: 1, width: 240, color: { dark: BRAND.navy, light: "#ffffff" } }).then(setQr).catch(() => undefined);
  }, [reward?.token]);

  // Keep the claim status fresh while the participant waits at the stall.
  usePolling(() => (reward ? loadReward(reward.id) : undefined), 12000, reward?.status === "pending");

  const spin = me?.spins[0];
  if (!me || !spin) {
    return (
      <Shell step={{ done: 2, current: 3 }} title="Your result">
        <Card>
          {error ? (
            <>
              <Notice tone="error">{error}</Notice>
              <GradientButton type="button" onClick={() => loadAll(true)}>
                Try again
              </GradientButton>
            </>
          ) : (
            <SkeletonCards rows={3} />
          )}
        </Card>
      </Shell>
    );
  }

  const isRetry = spin.outcome === "RETRY";
  const terms = campaign?.prizeTerms?.[spin.outcome];

  const claimable = !isRetry && Boolean(reward) && reward?.status === "pending";

  return (
    <Shell
      step={{ done: 2, current: 3 }}
      title={isRetry ? "Oops!" : <span className="inline-flex items-center justify-center gap-3 text-[clamp(1.9rem,9vw,2.4rem)] font-extrabold tracking-[-0.03em] lg:text-[clamp(2.6rem,3.6vw,3.4rem)]"><PartyPopper aria-hidden="true" className="size-[1em] shrink-0 text-brand-pink" strokeWidth={1.8} />Congratulations!</span>}
      subtitle={isRetry ? "Better luck next time. Thanks for playing with iZhinga." : "Your spin was successful. Here’s your reward!"}
      hero={
        isRetry ? null : (
          <div className="relative mt-3 lg:mt-0">
            <div aria-hidden="true" className="absolute inset-x-[6%] inset-y-[4%] -z-0 hidden rounded-[46%_54%_52%_48%/52%_44%_56%_48%] bg-gradient-to-br from-purple-tint via-white/70 to-pink-tint lg:block" />
            <Sparkles />
            <div className="relative lg:py-[8%]">
              <GiftArt className="max-w-[10.5rem] lg:max-w-[min(26rem,100%)] lg:w-[70%]" />
            </div>
          </div>
        )
      }
    >
      {!isRetry ? <Confetti /> : null}

      <div className="mx-auto w-full max-w-[min(100%,34rem)] pb-[6.5rem] lg:mx-0 lg:pb-0">
        {/* Result card: a "You Won" badge rides on the top edge */}
        <section aria-label="Your result" className="relative mt-4 lg:mt-1">
          <span className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-b from-gold-soft to-gold px-6 py-1.5 text-[1.0625rem] font-extrabold text-gold-ink shadow-[0_8px_16px_-8px_rgba(184,116,16,0.7)]">
            {isRetry ? "Your result" : "You Won"}
          </span>
          <div className="flex items-center gap-4 rounded-[1.75rem] bg-gradient-to-br from-white via-white to-pink-tint px-4 pb-5 pt-8 shadow-[0_0_0_1.5px_rgba(253,41,186,0.35),0_22px_40px_-26px_rgba(253,41,186,0.55)] sm:gap-7 sm:px-8">
            <span className="grid size-[5.25rem] shrink-0 place-items-center rounded-2xl bg-white shadow-[0_8px_16px_-12px_rgba(76,56,180,0.5)] sm:size-[6.5rem]">
              <RewardArt kind={spin.outcome as "MILES" | "COUPON" | "GIFT" | "LUCKY" | "RETRY"} size={96} />
            </span>
            <span aria-hidden="true" className="hidden h-[4.5rem] w-px shrink-0 bg-line sm:block" />
            <h2 className="t-h1 min-w-0">
              {(() => {
                const c = REWARD_COPY.find((x) => x.key === spin.outcome);
                if (!c) return <span className="text-navy">{labelOf(spin.outcome)}</span>;
                return (
                  <>
                    <span className="block text-navy">{c.lines[0]}</span>
                    {c.lines[1] ? <span className={`block ${isRetry ? "text-navy" : "grad-text"}`}>{c.lines[1]}</span> : null}
                  </>
                );
              })()}
            </h2>
          </div>
        </section>

        {isRetry ? (
          <div className="mt-4">
            <Notice>{me.campaign.bonusEnabled ? "A bonus spin may be available. Ask the stall team." : "There's no claim for this result. Thank you for playing with iZhinga!"}</Notice>
          </div>
        ) : (
          <p className="mx-auto mt-4 max-w-[32ch] text-balance text-center text-[1rem] font-medium leading-[1.5] text-navy">Show this screen to the stall team to claim your reward.</p>
        )}

        {reward && !isRetry ? (
          <>
            <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl bg-white/70 p-3.5 shadow-[0_0_0_1px_rgba(226,232,240,0.95)] sm:gap-4 sm:p-4">
              <div className="flex items-center gap-3">
                <Ticket className="size-6 shrink-0 text-brand-purple sm:size-[1.9rem]" strokeWidth={1.7} aria-hidden="true" />
                <div>
                  <p className="text-[0.8125rem] text-body">Claim code</p>
                  <p className="font-mono text-[1rem] font-extrabold tracking-[0.02em] text-navy sm:text-[1.1875rem]">{reward.displayCode}</p>
                </div>
              </div>
              <span aria-hidden="true" className="h-10 w-px bg-line" />
              <div className="flex items-center gap-3">
                <Clock className="size-6 shrink-0 text-brand-purple sm:size-[1.9rem]" strokeWidth={1.7} aria-hidden="true" />
                <div>
                  <p className="text-[0.8125rem] text-body">{reward.status === "claimed" ? "Claimed on" : reward.status === "expired" ? "Expired on" : "Valid until"}</p>
                  <p className="text-[0.8125rem] font-semibold leading-snug text-navy sm:text-[0.9375rem]">
                    {reward.status === "claimed" && reward.claimedAt ? formatIst(reward.claimedAt) : reward.expiresAt ? formatIst(reward.expiresAt) : "Today"} IST
                  </p>
                </div>
              </div>
            </div>
            {qr && showQr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="Your reward QR code" width={200} height={200} className="mx-auto mt-4 rounded-2xl bg-white p-2 shadow-[0_0_0_1px_rgba(120,130,220,.3),0_12px_24px_-12px_rgba(60,70,180,.35)]" />
            ) : null}
            {terms ? <p className="mx-auto mt-3 max-w-[44ch] text-center text-xs leading-relaxed text-body">{terms}</p> : null}
          </>
        ) : null}

        {error ? (
          <div className="mt-4 space-y-2">
            <Notice tone="error">{error}</Notice>
            <GhostButton type="button" onClick={() => loadAll(true)}>
              Reload reward ticket
            </GhostButton>
          </div>
        ) : null}
        {claimable ? (
          <GradientButton onClick={() => setShowQr((v) => !v)} aria-expanded={showQr}>
            <ScanLine size={20} aria-hidden="true" /> {showQr ? "Hide QR code" : "Claim at Stall"}
          </GradientButton>
        ) : null}
        <GhostButton onClick={() => router.push(campaignHome(slug))}>Done</GhostButton>
        <p className="mt-4 flex items-center justify-center gap-2 text-center text-[0.875rem] text-body">
          <Headset size={18} className="shrink-0 text-navy" aria-hidden="true" />
          {campaign?.supportContact ? <>Need help? {campaign.supportContact}</> : <>Need help? Ask any iZhinga team member at the stall.</>}
        </p>
      </div>
    </Shell>
  );
}
