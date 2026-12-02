"use client";

import { campaignBase } from "@/lib/client/paths";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, Check, Gift, Lock, MapPin } from "lucide-react";
import { api, apiShared, ApiError, peekShared, seedShared } from "@/lib/client/api";
import { nextStepPath } from "@/lib/client/steps";
import { usePolling } from "@/lib/client/usePolling";
import type { ParticipantState } from "@/server/services/participant";
import type { PublicCampaign } from "@/server/services/campaign";
import { Card, GradientButton, Notice, Shell, SkeletonCards, Toast } from "@/components/customer/ui";
import { FacebookIcon, InstagramIcon, PlayIcon, StarIcon } from "@/components/customer/art";

const ACTIVITIES: { key: "instagram" | "facebook" | "app" | "rating"; name: string; hint: string; label: string; Icon: () => ReactNode }[] = [
  { key: "instagram", name: "Instagram follow", hint: "Travel ideas and stall updates", label: "Follow us on Instagram", Icon: InstagramIcon },
  { key: "facebook", name: "Facebook follow", hint: "Offers and community news", label: "Follow us on Facebook", Icon: FacebookIcon },
  { key: "app", name: "App download", hint: "Register on the iZhinga app", label: "Download the iZhinga App", Icon: PlayIcon },
  { key: "rating", name: "Rating", hint: "Share your feedback on Google Play", label: "Rate & Review iZhinga", Icon: StarIcon },
];

const DoneTick = () => (
  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-success text-white shadow-[0_4px_8px_-3px_rgba(18,184,134,.7)]" aria-hidden="true">
    <Check size={16} strokeWidth={3.2} />
  </span>
);

export default function ActivitiesPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [me, setMe] = useState<ParticipantState | null>(() => peekShared<ParticipantState>("/api/me", 10_000));
  const [campaign, setCampaign] = useState<PublicCampaign | null>(() => peekShared<PublicCampaign>(`/api/campaigns/${slug}`, 120_000));
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((m: string) => {
    setToast(m);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  const load = useCallback(
    async (fresh = false) => {
      try {
        const s = fresh ? await api<ParticipantState>("/api/me") : await apiShared<ParticipantState>("/api/me", 4000);
        seedShared("/api/me", s);
        setLoadError(null);
        if (s.spins.length > 0) router.replace(`${campaignBase(slug)}/reward`);
        setMe(s);
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) router.replace(`${campaignBase(slug)}/register`);
        else setLoadError(e instanceof ApiError ? e.message : "Could not load your activities. Check your connection and try again.");
      }
    },
    [slug, router],
  );

  const loadCampaign = useCallback(() => {
    apiShared<PublicCampaign>(`/api/campaigns/${slug}`, 120_000).then(setCampaign).catch(() => undefined);
  }, [slug]);

  useEffect(() => {
    router.prefetch(`${campaignBase(slug)}/spin`);
    const t = setTimeout(() => void load(false), 0);
    loadCampaign();
    return () => clearTimeout(t);
  }, [load, loadCampaign, slug, router]);

  // When the stall team has to confirm the check-in, refresh gently until they do.
  const eligible = me?.participant.eligible ?? false;
  const [waiting, setWaiting] = useState(false);
  usePolling(() => load(true), 5000, Boolean(me) && !eligible && waiting);

  useEffect(() => {
    if (waiting && eligible) router.push(nextStepPath(slug, me!));
  }, [waiting, eligible, me, slug, router]);

  async function record(key: string, name: string) {
    if (me && !me.activities[key]) {
      const n = Object.keys(me.activities).length + 1;
      showToast(n >= ACTIVITIES.length ? `${name} noted. All 4 done!` : `${name} noted. ${n} of ${ACTIVITIES.length} done`);
    }
    setMe((prev) => {
      if (!prev || prev.activities[key]) return prev;
      const next: ParticipantState = { ...prev, activities: { ...prev.activities, [key]: "clicked" } };
      seedShared("/api/me", next);
      return next;
    });
    try {
      await api(`/api/activities/${key}`, { json: { status: "clicked" } });
    } catch {
      /* recording a tap never blocks the visitor */
    }
  }

  async function goSpin() {
    if (!me) return;
    setError(null);
    if (eligible) return router.push(nextStepPath(slug, me));
    let activeCampaign = campaign;
    if (!activeCampaign) {
      setBusy(true);
      try {
        activeCampaign = await apiShared<PublicCampaign>(`/api/campaigns/${slug}`, 120_000);
        setCampaign(activeCampaign);
      } catch (e) {
        setError(e instanceof ApiError ? e.message : "Could not check campaign settings. Please try again.");
        setBusy(false);
        return;
      }
    }
    if (activeCampaign.eligibilityMode === "free_checkin") {
      setBusy(true);
      try {
        await api("/api/check-in", { method: "POST", json: {} });
        seedShared("/api/me", { ...me, participant: { ...me.participant, eligible: true } });
        router.push(`${campaignBase(slug)}/spin`);
      } catch (e) {
        setError(e instanceof ApiError ? e.message : "We couldn't unlock your spin. Please try again.");
        setBusy(false);
      }
      return;
    }
    setBusy(false);
    setWaiting(true); // staff check-in: show the waiting note below and keep polling
  }

  if (!me) {
    return (
      <Shell step={{ done: 1, current: 2 }} title="Complete Activities">
        <Card>
          {loadError ? (
            <>
              <Notice tone="error">{loadError}</Notice>
              <GradientButton type="button" onClick={() => void load(true)}>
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

  const completed = ACTIVITIES.filter((a) => me.activities[a.key]).length;
  const total = ACTIVITIES.length;
  const allDone = completed === total;

  return (
    <Shell wide panel={false} step={{ done: 1, current: 2 }} title="Stay Connected with iZhinga!" subtitle="Enjoying your iZhinga experience? Connect with us on social media, explore the app, and share your feedback!">
      <div className="mx-auto w-full max-w-[min(100%,56rem)]">
        <ul className="grid gap-3 sm:grid-cols-2" aria-label="Activities">
          {ACTIVITIES.map(({ key, name, hint, label, Icon }) => {
            const href = campaign?.links[key];
            const done = Boolean(me.activities[key]);
            const inner = (
              <>
                <span className="grid size-[3.75rem] shrink-0 place-items-center rounded-2xl bg-white shadow-[0_8px_16px_-10px_rgba(76,56,180,0.45),0_0_0_1px_rgba(226,232,240,0.9)]">
                  <Icon />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[1.0625rem] font-extrabold leading-tight tracking-[-0.01em] text-navy">
                    {label}
                    <span className="sr-only">{done ? " (done)" : ""}</span>
                  </span>
                  <span className="mt-0.5 block text-[0.8125rem] leading-snug text-body">{hint}</span>
                </span>
                {done ? (
                  <DoneTick />
                ) : href ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-tint px-3 py-1.5 text-[0.8125rem] font-bold text-brand-blue">
                    Open <ArrowRight size={14} aria-hidden="true" />
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-line px-3 py-1.5 text-[0.8125rem] font-semibold text-body">Soon</span>
                )}
              </>
            );
            const base = `flex items-center gap-4 rounded-3xl p-[1.1rem] backdrop-blur-md transition-[transform,box-shadow] duration-200 ${done ? "bg-white/90 shadow-[0_0_0_2px_rgba(16,185,129,0.35),0_14px_28px_-20px_rgba(16,185,129,0.6)]" : "bg-white/80 shadow-[0_0_0_1px_rgba(226,232,240,0.95),0_14px_28px_-20px_rgba(76,56,180,0.4)] hover:-translate-y-0.5 hover:shadow-[0_0_0_1px_rgba(124,92,255,0.35),0_18px_30px_-18px_rgba(76,56,180,0.5)]"}`;
            return (
              <li key={key}>
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => record(key, name)} className={`${base} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple`}>
                    {inner}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  <div className={`${base} opacity-70`}>{inner}</div>
                )}
              </li>
            );
          })}
        </ul>

        {/* Progress */}
        <section className="mt-4 rounded-3xl bg-white/80 p-5 shadow-[0_0_0_1px_rgba(226,232,240,0.95),0_14px_28px_-20px_rgba(76,56,180,0.4)] backdrop-blur-md" aria-label="Your progress">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[0.9375rem] font-bold text-navy" aria-live="polite">
              <span className={`font-extrabold ${allDone ? "text-success" : "text-brand-purple"}`}>
                {completed} of {total}
              </span>{" "}
              activities completed
            </p>
            <span className={`rounded-full px-3 py-1 text-[0.8125rem] font-bold ${allDone ? "bg-success/15 text-success" : "bg-purple-tint text-brand-purple"}`}>
              {allDone ? "All done" : `${total - completed} to go`}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={completed} aria-label="Activities completed">
            {ACTIVITIES.map((a, i) => (
              <span key={a.key} className={`h-2 rounded-full transition-colors duration-300 ${i < completed ? "bg-gradient-to-r from-brand-blue to-brand-purple" : "bg-line"}`} />
            ))}
          </div>
          <p className="mt-3.5 text-[0.8125rem] leading-[1.55] text-body">
            {allDone || eligible ? "Great job! Your spin is unlocked." : "Complete all four to unlock your Spin & Win. Open each one, then come back here."}
          </p>
          <div className={`mt-4 flex items-center gap-3 rounded-2xl p-3.5 ${allDone || eligible ? "bg-gradient-to-r from-brand-blue/10 via-brand-purple/10 to-brand-pink/10" : "bg-surface"}`}>
            <span className={`grid size-10 shrink-0 place-items-center rounded-full ${allDone || eligible ? "bg-gradient-to-br from-brand-blue to-brand-pink text-white" : "bg-line text-body"}`} aria-hidden="true">
              {allDone || eligible ? <Gift size={19} /> : <Lock size={18} />}
            </span>
            <p className="text-[0.9375rem] font-bold text-navy">
              Spin &amp; Win <span className="font-medium text-body">{allDone || eligible ? "is ready. Tap below to spin!" : "unlocks after all four activities."}</span>
            </p>
          </div>
        </section>

        {allDone || eligible ? (
          <GradientButton onClick={goSpin} disabled={busy}>
            {busy ? "Unlocking…" : <>Continue to Spin &amp; Win <ArrowRight size={19} aria-hidden="true" /></>}
          </GradientButton>
        ) : null}

        {waiting && !eligible ? (
          <section className="mt-4 flex items-start gap-3 rounded-3xl bg-white/80 p-4 shadow-[0_0_0_1px_rgba(226,232,240,0.95)]" aria-live="polite">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-purple-tint text-brand-purple" aria-hidden="true">
              <MapPin size={21} />
            </span>
            <div>
              <h2 className="t-h3 text-navy">Check in at the iZhinga stall</h2>
              <p className="mt-0.5 text-[0.8125rem] leading-[1.5] text-body">Show this screen to a team member. It moves on by itself once you&apos;re checked in.</p>
            </div>
          </section>
        ) : null}
        {error ? (
          <div className="mt-3">
            <Notice tone="error">{error}</Notice>
          </div>
        ) : null}
      </div>
      <Toast message={toast} />
    </Shell>
  );
}
