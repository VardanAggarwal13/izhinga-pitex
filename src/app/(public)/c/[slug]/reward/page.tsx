"use client";

import { campaignHome, campaignBase } from "@/lib/client/paths";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Headset, PartyPopper } from "lucide-react";
import { api, apiShared, ApiError, peekShared } from "@/lib/client/api";
import type { ParticipantState } from "@/server/services/participant";
import type { PublicCampaign } from "@/server/services/campaign";
import { usePolling } from "@/lib/client/usePolling";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { Card, GhostButton, GradientButton, Notice, Shell, SkeletonCards } from "@/components/customer/ui";
import { GiftArt, RewardArt, Sparkles } from "@/components/customer/art";
import { Confetti } from "@/components/customer/Confetti";
import { REWARD_COPY } from "@/components/customer/rewardCopy";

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
  const [error, setError] = useState<string | null>(null);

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


  return (
    <Shell
      step={{ done: 2, current: 3 }}
      title={isRetry ? <span role="img" aria-label="Better luck next time" className="text-[clamp(3rem,16vw,4rem)] leading-none lg:text-[4.5rem]">😔</span> : <span className="inline-flex items-center justify-center gap-3 text-[clamp(1.9rem,9vw,2.4rem)] font-extrabold tracking-[-0.03em] lg:text-[clamp(2.6rem,3.6vw,3.4rem)]"><PartyPopper aria-hidden="true" className="size-[1em] shrink-0 text-brand-pink" strokeWidth={1.8} />Congratulations!</span>}
      subtitle={isRetry ? undefined : "Your spin was successful. Here’s your reward!"}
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
            <span className="grid size-[5.25rem] shrink-0 place-items-center overflow-hidden rounded-2xl bg-white shadow-[0_8px_16px_-12px_rgba(76,56,180,0.5)] sm:size-[7rem]">
              <span className="grid place-items-center sm:hidden"><RewardArt kind={spin.outcome as "MILES" | "COUPON" | "GIFT" | "LUCKY" | "RETRY"} size={52} /></span>
              <span className="hidden place-items-center sm:grid"><RewardArt kind={spin.outcome as "MILES" | "COUPON" | "GIFT" | "LUCKY" | "RETRY"} size={72} /></span>
            </span>
            <span aria-hidden="true" className="hidden h-[4.5rem] w-px shrink-0 bg-line sm:block" />
            <h2 className="t-h1 min-w-0 flex-1 break-words">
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
            <Notice>{me.campaign.bonusEnabled ? "A bonus spin may be available. Ask the stall team." : "Thank you for playing with iZhinga!"}</Notice>
          </div>
        ) : (
          spin.outcome === "LUCKY" ? (
            <div className="mx-auto mt-4 max-w-[30rem] rounded-2xl bg-white/80 p-4 text-center shadow-[0_0_0_1px_rgba(226,232,240,0.95)]">
              <p className="text-[1rem] font-bold leading-[1.45] text-navy">Contact the iZhinga team at the stall to confirm your Lucky Draw entry.</p>
              <p className="mt-2 text-[0.9375rem] leading-[1.55] text-body">The Lucky Draw winners will be announced on Saturday, 5 December and Sunday, 6 December.</p>
            </div>
          ) : spin.outcome === "GIFT" ? (
            <p className="mx-auto mt-4 max-w-[32ch] text-balance text-center text-[1rem] font-medium leading-[1.5] text-navy">Show this screen to the iZhinga stall team to claim your reward.</p>
          ) : (
            <div className="mx-auto mt-4 max-w-[30rem] rounded-2xl bg-white/80 p-4 text-center shadow-[0_0_0_1px_rgba(226,232,240,0.95)]">
              <p className="text-[1rem] font-bold leading-[1.45] text-navy">Your iZ Coins will be credited to your iZhinga app account within 24 to 48 hours.</p>
              <p className="mt-2 text-[0.9375rem] leading-[1.55] text-body">Sign up on the iZhinga app with the same mobile number or email you used here.</p>
            </div>
          )
        )}

        {!isRetry && terms ? <p className="mx-auto mt-3 max-w-[44ch] text-center text-xs leading-relaxed text-body">{terms}</p> : null}

        {error ? (
          <div className="mt-4 space-y-2">
            <Notice tone="error">{error}</Notice>
            <GhostButton type="button" onClick={() => loadAll(true)}>
              Reload reward ticket
            </GhostButton>
          </div>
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
