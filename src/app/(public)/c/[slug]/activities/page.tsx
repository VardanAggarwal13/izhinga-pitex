"use client";

import { campaignBase } from "@/lib/client/paths";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, Check, ChevronDown, Gift, Lock, MapPin } from "lucide-react";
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

/** How long a note about an opened activity is kept, in case the phone closes this page while the visitor is in the other app. */
const PENDING_MAX_AGE_MS = 60 * 60 * 1000;
/** Remembers an opened activity in case the phone closes this page while the visitor is in the other app. */
const PENDING_KEY = "pitex-activity-pending";

function rememberPending(key: string, name: string) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ key, name, at: Date.now() }));
  } catch {
    /* storage unavailable: the open tab still remembers */
  }
}

const DoneTick = () => (
  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-success text-white shadow-[0_4px_8px_-3px_rgba(18,184,134,.7)]" aria-hidden="true">
    <Check size={16} strokeWidth={3.2} />
  </span>
);

export default function ActivitiesPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [me, setMe] = useState<ParticipantState | null>(() => peekShared<ParticipantState>("/api/me", 5 * 60_000));
  const [campaign, setCampaign] = useState<PublicCampaign | null>(() => peekShared<PublicCampaign>(`/api/campaigns/${slug}`, 120_000));
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  /** The activity the visitor has opened and not yet come back from. */
  const [waitingKey, setWaitingKey] = useState<string | null>(null);
  const pending = useRef<{ key: string; name: string; leftAt: number | null } | null>(null);
  /** Activity saves still on their way to the server (the check-in must not start before the last one lands). */
  const writes = useRef<Promise<unknown>>(Promise.resolve());
  /** The background check-in, once it has started. */
  const checkIn = useRef<Promise<boolean> | null>(null);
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
    const save = api(`/api/activities/${key}`, { json: { status: "clicked" } }).catch(() => undefined); // a tap never blocks the visitor
    writes.current = Promise.all([writes.current, save]);
    await save;
  }

  // As soon as the last activity is done, unlock the spin in the background. By the time the visitor taps Continue it is
  // usually finished, so Continue is instant instead of waiting on the server.
  const everyDone = me ? ACTIVITIES.every((a) => me.activities[a.key]) : false;
  const alreadyEligible = me?.participant.eligible ?? false;
  const freeCheckIn = campaign?.eligibilityMode === "free_checkin";
  useEffect(() => {
    if (!everyDone || alreadyEligible || !freeCheckIn || checkIn.current) return;
    checkIn.current = writes.current
      .then(() => api("/api/check-in", { method: "POST", json: {} }))
      .then(() => {
        setMe((prev) => {
          if (!prev) return prev;
          const next: ParticipantState = { ...prev, participant: { ...prev.participant, eligible: true } };
          seedShared("/api/me", next);
          return next;
        });
        return true;
      })
      .catch(() => {
        checkIn.current = null; // Continue will try again and show any error
        return false;
      });
  }, [everyDone, alreadyEligible, freeCheckIn]);

  /** The visitor opened an activity. It is not counted yet: it counts when they come back to this page. */
  function open(key: string, name: string) {
    if (me?.activities[key]) return;
    pending.current = { key, name, leftAt: null };
    setWaitingKey(key);
    rememberPending(key, name);
  }

  // Count the activity when the visitor returns. These are plain browser events, so they cost nothing while the visitor is away.
  const recordRef = useRef(record);
  useEffect(() => {
    recordRef.current = record;
  });
  useEffect(() => {
    const left = () => {
      const p = pending.current;
      if (p && p.leftAt === null) p.leftAt = Date.now();
    };
    const back = () => {
      const p = pending.current;
      if (!p || p.leftAt === null) return;
      pending.current = null;
      setWaitingKey(null);
      try {
        sessionStorage.removeItem(PENDING_KEY);
      } catch {
        /* ignore */
      }
      void recordRef.current(p.key, p.name);
    };
    const onVisibility = () => (document.visibilityState === "hidden" ? left() : back());
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", left);
    window.addEventListener("focus", back);
    window.addEventListener("pageshow", back);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", left);
      window.removeEventListener("focus", back);
      window.removeEventListener("pageshow", back);
    };
  }, []);

  // The page was closed by the phone while the visitor was in the other app: they are back, so count it now.
  const loaded = Boolean(me);
  useEffect(() => {
    if (!loaded) return;
    try {
      const raw = sessionStorage.getItem(PENDING_KEY);
      if (!raw) return;
      sessionStorage.removeItem(PENDING_KEY);
      const saved = JSON.parse(raw) as { key: string; name: string; at: number };
      if (Date.now() - saved.at < PENDING_MAX_AGE_MS) void recordRef.current(saved.key, saved.name);
    } catch {
      /* ignore */
    }
  }, [loaded]);

  async function goSpin() {
    if (!me) return;
    setError(null);
    if (eligible) return router.push(nextStepPath(slug, me));
    if (checkIn.current) {
      // The background check-in is already on its way: wait for what is left of it, then go.
      setBusy(true);
      if (await checkIn.current) return router.push(`${campaignBase(slug)}/spin`);
      setBusy(false);
    }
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
                ) : waitingKey === key ? (
                  <span className="inline-flex shrink-0 items-center rounded-full bg-purple-tint px-3 py-1.5 text-[0.8125rem] font-bold text-brand-purple">Come back to confirm</span>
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
                  <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => open(key, name)} className={`${base} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple`}>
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

        {/* Help for the rating task: where to tap on Google Play, and questions to think about. Users write in their own words. */}
        {(
          <details className="group mt-3 rounded-3xl bg-white/80 shadow-[0_0_0_1px_rgba(226,232,240,0.95),0_14px_28px_-20px_rgba(76,56,180,0.4)] backdrop-blur-md">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-3xl px-5 py-3.5 text-[0.9375rem] font-bold text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple [&::-webkit-details-marker]:hidden">
              How to leave your review
              <ChevronDown size={18} className="shrink-0 text-brand-purple transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="space-y-4 px-5 pb-5 text-[0.875rem] leading-[1.55] text-body">
              <ol className="space-y-2.5">
                {[
                  "Tap Rate & Review iZhinga above. Google Play opens.",
                  "Scroll down to Ratings and reviews.",
                  "Tap Rate this app, choose your stars and tap Write a review.",
                  "Post it, then come back here.",
                ].map((step, i) => (
                  <li key={step} className="flex gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-blue-tint text-[0.75rem] font-extrabold text-brand-blue">{i + 1}</span>
                    <span className="pt-px">{step}</span>
                  </li>
                ))}
              </ol>
              <div>
                <p className="font-bold text-navy">Not sure what to write? Think about:</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  <li>What did you like about finding or booking your trip?</li>
                  <li>Which feature would you use most?</li>
                  <li>How easy was the app to use?</li>
                </ul>
                <p className="mt-2">Write it in your own words, based on your own experience.</p>
              </div>
            </div>
          </details>
        )}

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
