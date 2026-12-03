"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { BadgePercent, Gift, type LucideIcon } from "lucide-react";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { WHEEL_COLORS } from "./ui";

// Coins and the golden ticket use the artwork from the design; the others are white line icons.
const SECTOR_IMAGE: Record<string, { src: string; w: number; h: number }> = {
  MILES: { src: "/brand/ref/r-miles.webp", w: 360, h: 308 },
  LUCKY: { src: "/brand/ref/r-lucky.webp", w: 360, h: 223 },
};
const SECTOR_ICON: Record<string, LucideIcon> = { GIFT: Gift, COUPON: BadgePercent };
// Where each sector's icon and label sit, in units of the wheel width (x right, y down from the hub).
// Each block is sized to stay inside its own wedge: clear of the logo hub, the sector dividers and the rim lights.
const LAYOUT: Record<string, { cx: number; top: number; width: number; font: number; icon: number }> = {
  MILES: { cx: 0, top: -0.385, width: 0.34, font: 0.047, icon: 0.1 },
  RETRY: { cx: 0.284, top: -0.196, width: 0.27, font: 0.037, icon: 0.08 },
  GIFT: { cx: 0.158, top: 0.1, width: 0.27, font: 0.044, icon: 0.078 },
  COUPON: { cx: -0.158, top: 0.1, width: 0.27, font: 0.047, icon: 0.072 },
  LUCKY: { cx: -0.272, top: -0.185, width: 0.27, font: 0.047, icon: 0.1 },
};
/** What is written on the wheel: two short lines that fit inside a wedge. The full names are on the Rewards page and the result screen. */
const WHEEL_TEXT: Record<string, [string, string]> = {
  MILES: ["100 iZ", "Coins"],
  RETRY: ["Better luck", "next time"],
  GIFT: ["Gift From", "iZhinga"],
  COUPON: ["300 iZ", "Coins"],
  LUCKY: ["Lucky", "Draw"],
};
const ORDER = REWARD_LABELS.map((r) => r.key);
const SEG = 360 / ORDER.length;
const BULBS = 18;

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getReduced = () => window.matchMedia(REDUCED_QUERY).matches;

/**
 * Presentational 3D wheel. It never decides anything: the moment a spin is requested it starts turning (so a tap feels
 * instant), and when the server's outcome arrives it slows smoothly onto that segment.
 * Segment i is centred at i*72deg from the top; the pin is at the top.
 */
const ACCEL = 2600; // deg/s^2 while speeding up
const MAX_SPEED = 900; // deg/s
const MIN_TRAVEL = 600; // always turn at least this far after the result is known

export function Wheel({ outcome, spinRequested = false, onDone, large = false, onSpin, spinDisabled = false }: { outcome: string | null; spinRequested?: boolean; onDone?: () => void; large?: boolean; onSpin?: () => void; spinDisabled?: boolean }) {
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, () => false);
  const [finished, setFinished] = useState(false);
  const doneRef = useRef(onDone);
  const outcomeRef = useRef<string | null>(outcome);
  const disc = useRef<HTMLDivElement>(null);
  const angle = useRef(0);
  const speed = useRef(0);

  useEffect(() => {
    doneRef.current = onDone;
    outcomeRef.current = outcome;
  });

  // One animation loop per spin: free-spin at once, then ease out onto the outcome when it is known.
  useEffect(() => {
    if (!spinRequested) return;
    let raf = 0;
    let last = performance.now();
    let plan: { from: number; dist: number; v0: number; dur: number; t0: number } | null = null;
    const paint = () => {
      if (disc.current) disc.current.style.transform = `rotate(${angle.current}deg)`;
    };
    const finish = () => {
      setFinished(true);
      doneRef.current?.();
    };
    const target = (o: string) => -Math.max(0, ORDER.indexOf(o as (typeof ORDER)[number])) * SEG;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const o = outcomeRef.current;
      if (o && !plan) {
        if (reduced) {
          angle.current = target(o);
          paint();
          setTimeout(finish, 400);
          return;
        }
        const from = angle.current;
        const want = target(o);
        let end = from + MIN_TRAVEL;
        end += (((want - end) % 360) + 360) % 360; // next angle at or after from+MIN_TRAVEL that lands on the segment
        const dist = end - from;
        const v0 = Math.max(speed.current, 240);
        plan = { from, dist, v0, dur: Math.min(3.4, Math.max(2, (3 * dist) / v0)), t0: now };
      }
      if (plan) {
        const u = Math.min(1, (now - plan.t0) / 1000 / plan.dur);
        angle.current = plan.from + plan.dist * (1 - Math.pow(1 - u, 3));
        paint();
        if (u >= 1) return finish();
      } else if (!reduced) {
        speed.current = Math.min(MAX_SPEED, speed.current + ACCEL * dt);
        angle.current += speed.current * dt;
        paint();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [spinRequested, reduced]);

  // The request failed: let the wheel glide to a stop instead of freezing.
  useEffect(() => {
    if (spinRequested || speed.current <= 0) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      speed.current *= Math.pow(0.04, dt);
      angle.current += speed.current * dt;
      if (disc.current) disc.current.style.transform = `rotate(${angle.current}deg)`;
      if (speed.current > 8) raf = requestAnimationFrame(tick);
      else speed.current = 0;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [spinRequested]);

  const spinning = spinRequested && !finished;

  const segments = ORDER.map((k, i) => `${WHEEL_COLORS[k]} ${i * SEG}deg ${(i + 1) * SEG}deg`).join(", ");
  const dividers = `repeating-conic-gradient(from -${SEG / 2}deg, rgba(255,255,255,.85) 0 .7deg, transparent .7deg ${SEG}deg)`;
  const shade = "radial-gradient(circle at 50% 50%, rgba(255,255,255,0) 0 38%, rgba(255,255,255,.16) 39% 41%, rgba(255,255,255,0) 42%)";

  return (
    <div className={`wheel-scene ${large ? "lg" : ""}`} role="group" aria-label="Prize wheel">
      <div className="wheel-pin" aria-hidden="true" />
      <div className="wheel-tilt">
        <div className={`wheel-rim ${spinning ? "spinning" : ""}`}>
          {Array.from({ length: BULBS }, (_, i) => (
            <span key={i} className="wheel-bulb" style={{ ["--a" as string]: `${(360 / BULBS) * i}deg` }} aria-hidden="true" />
          ))}
          <div
            ref={disc}
            className="wheel-disc"
            style={{
              background: `${dividers}, ${shade}, conic-gradient(from -${SEG / 2}deg, ${segments})`,
            }}
          >
            {REWARD_LABELS.map((r) => {
              const img = SECTOR_IMAGE[r.key];
              const Icon = SECTOR_ICON[r.key];
              const L = LAYOUT[r.key];
              return (
                <span
                  key={r.key}
                  className="absolute left-1/2 top-1/2 flex flex-col items-center text-center font-extrabold leading-[1.1] text-white [text-shadow:0_1px_3px_rgba(0,0,0,.4)]"
                  style={{
                    width: `calc(var(--w) * ${L.width})`,
                    fontSize: `clamp(0.6875rem, calc(var(--w) * ${L.font}), 1.0625rem)`,
                    transform: `translate(calc(var(--w) * ${L.cx - L.width / 2}), calc(var(--w) * ${L.top}))`,
                  }}
                >
                  <span className="mb-[0.12em] flex items-end justify-center" style={{ height: `calc(var(--w) * ${L.icon})` }} aria-hidden="true">
                    {r.key === "RETRY" ? (
                      <span className="leading-none" style={{ fontSize: `calc(var(--w) * ${L.icon * 0.9})` }}>😔</span>
                    ) : img ? (
                      <Image src={img.src} alt="" width={img.w} height={img.h} priority className="h-full w-auto object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,.3)]" />
                    ) : Icon ? (
                      <Icon strokeWidth={2.2} className="drop-shadow-[0_1px_2px_rgba(0,0,0,.35)]" style={{ width: `calc(var(--w) * ${L.icon * 0.92})`, height: `calc(var(--w) * ${L.icon * 0.92})` }} />
                    ) : null}
                  </span>
                  <span aria-hidden="true">
                    {WHEEL_TEXT[r.key].map((line) => (
                      <span key={line} className="block whitespace-nowrap">
                        {line}
                      </span>
                    ))}
                  </span>
                  <span className="sr-only">{r.label}</span>
                </span>
              );
            })}
          </div>
          <div className="wheel-gloss" aria-hidden="true" />
          {onSpin ? (
            <button type="button" onClick={onSpin} disabled={spinDisabled} aria-label="Spin the wheel" className="wheel-hub wheel-hub-btn">
              <Image src="/brand/logo-mark.webp" alt="" width={153} height={182} priority className="wheel-logo" />
            </button>
          ) : (
            <div className="wheel-hub">
              <Image src="/brand/logo-mark.webp" alt="" width={153} height={182} priority className="wheel-logo" />
            </div>
          )}
        </div>
      </div>
      <div className="wheel-floor" aria-hidden="true" />
      <div className="wheel-stand" aria-hidden="true" />
    </div>
  );
}
