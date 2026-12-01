"use client";

import { campaignHome, campaignBase } from "@/lib/client/paths";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import QRCode from "qrcode";
import { ScanLine } from "lucide-react";
import { api, apiShared, ApiError, formatIst } from "@/lib/client/api";
import type { ParticipantState } from "@/server/services/participant";
import type { PublicCampaign } from "@/server/services/campaign";
import { usePolling } from "@/lib/client/usePolling";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { Card, GhostButton, GradientButton, Notice, Shell } from "@/components/customer/ui";
import { GiftArt, RewardArt, Sparkles } from "@/components/customer/art";
import { Confetti } from "@/components/customer/Confetti";

type Reward = { id: string; type: string; status: string; displayCode: string; expiresAt: string | null; claimedAt: string | null; token?: string };

const labelOf = (key: string) => REWARD_LABELS.find((r) => r.key === key)?.label ?? key;

export default function RewardPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [me, setMe] = useState<ParticipantState | null>(null);
  const [campaign, setCampaign] = useState<PublicCampaign | null>(null);
  const [reward, setReward] = useState<Reward | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);

  const loadReward = useCallback(async (id: string) => {
    const r = await api<Reward>(`/api/rewards/${id}`);
    setReward(r);
    return r;
  }, []);

  useEffect(() => {
    apiShared<ParticipantState>("/api/me")
      .then(async (s) => {
        if (s.spins.length === 0) return router.replace(`${campaignBase(slug)}/${s.participant.eligible ? "spin" : "activities"}`);
        setMe(s);
        if (s.rewards[0]) await loadReward(s.rewards[0].id);
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) router.replace(`${campaignBase(slug)}/register`);
        else setError(e.message);
      });
    apiShared<PublicCampaign>(`/api/campaigns/${slug}`, 120_000).then(setCampaign).catch(() => undefined);
  }, [slug, router, loadReward]);

  useEffect(() => {
    if (reward?.token) QRCode.toDataURL(reward.token, { margin: 1, width: 240, color: { dark: "#141b33", light: "#ffffff" } }).then(setQr).catch(() => undefined);
  }, [reward?.token]);

  // Keep the claim status fresh while the participant waits at the stall.
  usePolling(() => (reward ? loadReward(reward.id) : undefined), 12000, reward?.status === "pending");

  const spin = me?.spins[0];
  if (!me || !spin) {
    return (
      <Shell step={{ done: 2, current: 3 }} title="Your result">
        <Card>{error ? <Notice tone="error">{error}</Notice> : <p aria-live="polite" className="py-4 text-center text-[#4F559B]">Loading…</p>}</Card>
      </Shell>
    );
  }

  const isRetry = spin.outcome === "RETRY";
  const terms = campaign?.prizeTerms?.[spin.outcome];

  const claimable = !isRetry && Boolean(reward) && reward?.status === "pending";

  return (
    <Shell
      step={{ done: 2, current: 3 }}
      title={isRetry ? "Not this time" : <span className="grad-text text-[clamp(2rem,10vw,2.5rem)] font-black tracking-[-0.04em]">Congratulations!</span>}
      subtitle={isRetry ? "Better luck next time. Thanks for playing." : undefined}
      hero={
        isRetry ? null : (
          <div className="relative mt-3">
            <Sparkles />
            <GiftArt />
          </div>
        )
      }
    >
      {!isRetry ? <Confetti /> : null}

      <div className="ticket-card">
        <p className="text-[1.05rem] font-bold text-[#14185A]">{isRetry ? "Your result" : "You Won"}</p>
        <h2 className={`mt-0.5 text-[1.7rem] font-extrabold leading-tight tracking-[-0.02em] ${isRetry ? "text-[#14185A]" : "text-[#E5156F]"}`}>{labelOf(spin.outcome)}</h2>
        <div className="mt-3 flex min-h-[5.25rem] items-center justify-center">
          <RewardArt kind={spin.outcome as "MILES" | "COUPON" | "GIFT" | "LUCKY" | "RETRY"} size={84} />
        </div>
      </div>

      {isRetry ? (
        <div className="mt-4">
          <Notice>{me.campaign.bonusEnabled ? "A bonus spin may be available. Ask the stall team." : "There's no claim for this result. Thank you for playing with iZhinga!"}</Notice>
        </div>
      ) : (
        <p className="mx-auto mt-5 max-w-[26ch] text-center text-[1rem] leading-[1.5] text-[#2B3170]">Show this screen to the stall team to claim your reward.</p>
      )}

      {reward && !isRetry ? (
        <div className="mt-3 text-center text-xs text-[#4F559B]">
          {qr && showQr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt="Your reward QR code" width={200} height={200} className="mx-auto my-3 rounded-2xl bg-white p-2 shadow-[0_0_0_1px_rgba(120,130,220,.3),0_12px_24px_-12px_rgba(60,70,180,.35)]" />
          ) : null}
          <p>
            Claim code <span className="font-mono font-bold tracking-[0.08em] text-[#14185A]">{reward.displayCode}</span> ·{" "}
            <span className={reward.status === "pending" ? "font-semibold text-[#1E7BFF]" : "font-semibold"}>
              {reward.status === "claimed" ? "Claimed" : reward.status === "expired" ? "Expired" : "Ready to claim"}
            </span>
          </p>
          {reward.expiresAt ? <p className="mt-1">Valid until {formatIst(reward.expiresAt)} IST</p> : null}
          {reward.claimedAt ? <p className="mt-1">Claimed on {formatIst(reward.claimedAt)} IST</p> : null}
          {terms ? <p className="mx-auto mt-2 max-w-[36ch] leading-relaxed">{terms}</p> : null}
        </div>
      ) : null}

      {claimable ? (
        <GradientButton onClick={() => setShowQr((v) => !v)} aria-expanded={showQr}>
          <ScanLine size={19} aria-hidden="true" /> {showQr ? "Hide QR code" : "Claim at Stall"}
        </GradientButton>
      ) : null}
      <GhostButton onClick={() => router.push(campaignHome(slug))}>Done</GhostButton>
      {campaign?.supportContact ? <p className="mt-4 text-center text-xs text-[#4F559B]">Need help? {campaign.supportContact}</p> : null}
    </Shell>
  );
}
