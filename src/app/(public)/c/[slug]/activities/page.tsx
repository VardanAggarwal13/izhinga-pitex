"use client";

import { campaignBase } from "@/lib/client/paths";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, Check, MapPin } from "lucide-react";
import { api, apiShared, ApiError } from "@/lib/client/api";
import { nextStepPath } from "@/lib/client/steps";
import { usePolling } from "@/lib/client/usePolling";
import type { ParticipantState } from "@/server/services/participant";
import type { PublicCampaign } from "@/server/services/campaign";
import { Card, GradientButton, Notice, Shell } from "@/components/customer/ui";
import { FacebookIcon, InstagramIcon, PlayIcon, StarIcon } from "@/components/customer/art";

const ACTIVITIES: { key: "instagram" | "facebook" | "app" | "rating"; label: ReactNode; Icon: () => ReactNode }[] = [
  { key: "instagram", label: <>Follow us on<br />Instagram</>, Icon: InstagramIcon },
  { key: "facebook", label: <>Follow us on<br />Facebook</>, Icon: FacebookIcon },
  { key: "app", label: <>Download &amp; Register<br />on iZhinga App</>, Icon: PlayIcon },
  { key: "rating", label: <>Rate &amp; Review<br />iZhinga</>, Icon: StarIcon },
];

const DoneTick = () => (
  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#12b886] text-white shadow-[0_4px_8px_-3px_rgba(18,184,134,.7)]" aria-hidden="true">
    <Check size={16} strokeWidth={3.2} />
  </span>
);

export default function ActivitiesPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [me, setMe] = useState<ParticipantState | null>(null);
  const [campaign, setCampaign] = useState<PublicCampaign | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const s = await api<ParticipantState>("/api/me");
      if (s.spins.length > 0) router.replace(`${campaignBase(slug)}/reward`);
      setMe(s);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) router.replace(`${campaignBase(slug)}/register`);
    }
  }, [slug, router]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    apiShared<PublicCampaign>(`/api/campaigns/${slug}`, 120_000).then(setCampaign).catch(() => undefined);
    return () => clearTimeout(t);
  }, [load, slug]);

  // When the stall team has to confirm the check-in, refresh gently until they do.
  const eligible = me?.participant.eligible ?? false;
  const [waiting, setWaiting] = useState(false);
  usePolling(load, 5000, Boolean(me) && !eligible && waiting);

  useEffect(() => {
    if (waiting && eligible) router.push(nextStepPath(slug, me!));
  }, [waiting, eligible, me, slug, router]);

  async function record(key: string) {
    try {
      await api(`/api/activities/${key}`, { json: { status: "clicked" } });
      await load();
    } catch {
      /* recording a tap never blocks the visitor */
    }
  }

  const free = campaign?.eligibilityMode === "free_checkin";

  async function goSpin() {
    if (!me) return;
    setError(null);
    if (eligible) return router.push(nextStepPath(slug, me));
    if (free) {
      setBusy(true);
      try {
        await api("/api/check-in", { method: "POST", json: {} });
        router.push(`${campaignBase(slug)}/spin`);
      } catch (e) {
        setError(e instanceof ApiError ? e.message : "We couldn't unlock your spin. Please try again.");
        setBusy(false);
      }
      return;
    }
    setWaiting(true); // staff check-in: show the waiting note below and keep polling
  }

  if (!me) {
    return (
      <Shell step={{ done: 1, current: 2 }} title="Complete Activities">
        <Card>
          <p aria-live="polite" className="py-4 text-center text-[#4F559B]">Loading…</p>
        </Card>
      </Shell>
    );
  }

  const completed = ACTIVITIES.filter((a) => me.activities[a.key]).length;
  const total = ACTIVITIES.length;
  const allDone = completed === total;

  return (
    <Shell step={{ done: 1, current: 2 }} title="Complete Activities" subtitle={`Finish all ${total} activities to unlock the Spin & Win.`}>
      <ul className="space-y-3" aria-label="Activities">
        {ACTIVITIES.map(({ key, label, Icon }) => {
          const href = campaign?.links[key];
          const done = Boolean(me.activities[key]);
          const inner = (
            <>
              <span className="grid size-10 shrink-0 place-items-center">
                <Icon />
              </span>
              <span className="flex-1 text-[0.9375rem] font-bold leading-tight text-[#14185A]">
                {label}
                <span className="sr-only">{done ? " (done)" : ""}</span>
              </span>
              {done ? <DoneTick /> : href ? <ArrowRight size={20} className="shrink-0 text-[#3A3F86]" aria-hidden="true" /> : <span className="text-xs font-semibold text-[#666CA3]">Soon</span>}
            </>
          );
          return (
            <li key={key}>
              {href ? (
                <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => record(key)} className={`act-row ${done ? "done" : ""}`}>
                  {inner}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                <div className={`act-row opacity-70 ${done ? "done" : ""}`}>{inner}</div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-6 text-center">
        <p className="text-sm font-semibold text-[#2B3170]" aria-live="polite">
          <span className={allDone ? "font-extrabold text-[#0e9f6e]" : "font-extrabold text-[#D90073]"}>
            {completed} of {total}
          </span>{" "}
          Activities Completed
        </p>
        <div className="progress-track mt-2.5" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={completed} aria-label="Activities completed">
          <div className="progress-fill" style={{ width: `${(completed / total) * 100}%` }} />
        </div>
      </div>

      {allDone || eligible ? (
        <GradientButton onClick={goSpin} disabled={busy}>
          {busy ? "Unlocking…" : <>Spin the Wheel Now <ArrowRight size={19} aria-hidden="true" /></>}
        </GradientButton>
      ) : null}

      {waiting && !eligible ? (
        <section className="glass mt-4 flex items-start gap-3 p-4" aria-live="polite">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#efeaff] text-[#7C5CFF]" aria-hidden="true">
            <MapPin size={21} />
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-[#14185A]">Check in at the iZhinga stall</h2>
            <p className="mt-0.5 text-[0.8125rem] leading-[1.5] text-[#4F559B]">Show this screen to a team member. It moves on by itself once you&apos;re checked in.</p>
          </div>
        </section>
      ) : null}
      {error ? (
        <div className="mt-3">
          <Notice tone="error">{error}</Notice>
        </div>
      ) : null}
    </Shell>
  );
}
