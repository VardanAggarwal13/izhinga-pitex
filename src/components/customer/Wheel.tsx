"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { BadgePercent, Clover, Gift, type LucideIcon } from "lucide-react";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { WHEEL_COLORS } from "./ui";

// Coins and the golden ticket use the artwork from the design; the others are white line icons.
const SECTOR_IMAGE: Record<string, { src: string; w: number; h: number }> = {
  MILES: { src: "/brand/ref/r-miles.webp", w: 360, h: 308 },
  LUCKY: { src: "/brand/ref/r-lucky.webp", w: 360, h: 223 },
};
const SECTOR_ICON: Record<string, LucideIcon> = { RETRY: Clover, GIFT: Gift, COUPON: BadgePercent };
// Where each sector's icon and label sit, in units of the wheel width (x right, y down from the hub).
// Each block is sized to stay inside its own wedge: clear of the logo hub, the sector dividers and the rim lights.
const LAYOUT: Record<string, { cx: number; top: number; width: number; font: number; icon: number }> = {
  MILES: { cx: 0, top: -0.385, width: 0.34, font: 0.044, icon: 0.1 },
  RETRY: { cx: 0.262, top: -0.175, width: 0.27, font: 0.033, icon: 0.085 },
  GIFT: { cx: 0.158, top: 0.106, width: 0.25, font: 0.039, icon: 0.078 },
  COUPON: { cx: -0.158, top: 0.098, width: 0.26, font: 0.035, icon: 0.072 },
  LUCKY: { cx: -0.272, top: -0.195, width: 0.27, font: 0.042, icon: 0.1 },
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
 * Presentational 3D wheel. It never decides anything: it animates to the outcome the server returned.
 * Segment i is centred at i*72deg from the top; the pin is at the top.
 */
export function Wheel({ outcome, onDone, large = false, onSpin, spinDisabled = false }: { outcome: string | null; onDone?: () => void; large?: boolean; onSpin?: () => void; spinDisabled?: boolean }) {
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, () => false);
  const [finished, setFinished] = useState(false);
  const doneRef = useRef(onDone);

  useEffect(() => {
    doneRef.current = onDone;
  });

  // Rotation is derived from the server's outcome, so there is no state to keep in sync.
  const idx = outcome ? Math.max(0, ORDER.indexOf(outcome as (typeof ORDER)[number])) : 0;
  const rotation = outcome ? 360 * 6 - idx * SEG : 0;
  const spinning = outcome !== null && !finished;

  useEffect(() => {
    if (!outcome) return;
    const t = setTimeout(() => {
      setFinished(true);
      doneRef.current?.();
    }, reduced ? 400 : 3000);
    return () => clearTimeout(t);
  }, [outcome, reduced]);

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
            className="wheel-disc"
            style={{
              background: `${dividers}, ${shade}, conic-gradient(from -${SEG / 2}deg, ${segments})`,
              transform: `rotate(${rotation}deg)`,
              transition: reduced ? "none" : "transform 2.5s cubic-bezier(.12,.8,.18,1)",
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
                    fontSize: `clamp(0.625rem, calc(var(--w) * ${L.font}), 1rem)`,
                    transform: `translate(calc(var(--w) * ${L.cx - L.width / 2}), calc(var(--w) * ${L.top}))`,
                  }}
                >
                  <span className="mb-[0.12em] flex items-end justify-center" style={{ height: `calc(var(--w) * ${L.icon})` }} aria-hidden="true">
                    {img ? (
                      <Image src={img.src} alt="" width={img.w} height={img.h} priority className="h-full w-auto object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,.3)]" />
                    ) : Icon ? (
                      <Icon strokeWidth={2.2} className="drop-shadow-[0_1px_2px_rgba(0,0,0,.35)]" style={{ width: `calc(var(--w) * ${L.icon * 0.92})`, height: `calc(var(--w) * ${L.icon * 0.92})` }} />
                    ) : null}
                  </span>
                  {r.label}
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
