import type { ReactNode } from "react";
import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { BALLS, BRAND } from "@/lib/brand";
import { Wordmark } from "@/components/ui/Wordmark";

/**
 * The shared desktop frame (laptops and desktops, from 1024px): the floating menu bar and the soft wave background.
 * Every participant page uses it, so they all look like one product. Phones and tablets keep the single-column layout.
 */

/** Event dates shown in the top bar. */
export const EVENT_DATES = "3 Dec – 7 Dec";
/** Opens the iZhinga stall on Google Maps (in a new tab). */
export const STALL_MAP_URL = "https://www.google.com/maps/search/31.656505576974972,+74.85345392810984?sa=X&ved=1t:242&ictx=111";

export type NavKey = "campaign" | "rewards" | "about";

const linkClass = "py-1 hover:text-brand-purple";
const activeClass =
  "relative py-1 font-bold text-brand-purple after:absolute after:inset-x-0 after:-bottom-1.5 after:h-0.5 after:rounded-full after:bg-brand-purple";

/**
 * Floating menu bar. On the front page the menu items scroll to its sections (`onLanding`); on every other page they
 * go to the matching page.
 */
export function DesktopHeader({ base = "", active, onLanding = false }: { base?: string; active?: NavKey; onLanding?: boolean }) {
  const item = (key: NavKey, label: string, href: string, anchor = false) => {
    const cls = active === key ? activeClass : linkClass;
    const current = active === key ? ({ "aria-current": "page" } as const) : {};
    return anchor ? (
      <a href={href} className={cls} {...current}>
        {label}
      </a>
    ) : (
      <Link href={href} className={cls} {...current}>
        {label}
      </Link>
    );
  };

  return (
    <header className="sticky top-3 z-40 hidden h-[4.27rem] items-center justify-between gap-6 rounded-full border border-line bg-white/95 px-6 shadow-[0_8px_26px_-10px_rgba(15,23,42,0.22)] backdrop-blur lg:flex">
      <Link href={base || "/"} aria-label="iZhinga PITEX home">
        <Wordmark suffix="PITEX" />
      </Link>
      <nav aria-label="Main" className="flex items-center gap-[clamp(1rem,2.4vw,2.25rem)] text-[0.9375rem] font-semibold text-navy">
        {onLanding ? item("campaign", "PITEX Campaign", "#top", true) : item("campaign", "PITEX Campaign", base || "/")}
        {onLanding ? (
          <a href="#how-it-works" className={linkClass}>
            How It Works
          </a>
        ) : (
          <Link href={`${base}/#how-it-works`} className={linkClass}>
            How It Works
          </Link>
        )}
        {onLanding ? (
          <a href="#rewards" className={linkClass}>
            Rewards
          </a>
        ) : (
          item("rewards", "Rewards", `${base}/rewards`)
        )}
        {item("about", "About iZhinga", `${base}/about`)}
      </nav>
      <div className="hidden items-center gap-5 text-sm font-medium text-navy xl:flex">
        <span className="inline-flex items-center gap-2">
          <CalendarDays size={18} aria-hidden="true" /> {EVENT_DATES}
        </span>
        <a
          href={STALL_MAP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full px-1 py-1 transition-colors hover:text-brand-purple focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-purple"
        >
          <MapPin size={18} aria-hidden="true" /> iZhinga Stall, PITEX<span className="sr-only"> (opens Google Maps)</span>
        </a>
      </div>
    </header>
  );
}

/** Layered soft waves behind the page content (the colour wash itself comes from `.page-bg` in design.css). */
export function DesktopWaves({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 320" preserveAspectRatio="none" className={`pointer-events-none absolute inset-x-0 top-[26rem] hidden h-[26rem] w-full [mask-image:linear-gradient(180deg,#000_45%,transparent)] lg:block ${className}`}>
      <path d="M0 140 C 200 60, 420 70, 640 130 S 1060 200, 1240 120 S 1400 60, 1440 90 L1440 320 L0 320 Z" fill={BRAND.surface} fillOpacity="0.7" />
      <path d="M0 200 C 240 130, 480 150, 720 200 S 1180 260, 1440 170 L1440 320 L0 320 Z" fill={BRAND.purpleTint} fillOpacity="0.7" />
      <path d="M0 250 C 300 210, 560 230, 820 262 S 1260 290, 1440 240 L1440 320 L0 320 Z" fill={BRAND.surface} fillOpacity="0.6" />
    </svg>
  );
}

export { BALLS };

/** Glossy 3D ball used for numbered steps and feature icons (same look as the landing page steps). */
export function GlossBall({ tone, size = "3.25rem", children }: { tone: readonly [string, string, string]; size?: string; children: ReactNode }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full font-extrabold text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.25)]"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 32% 24%, ${tone[0]} 0%, ${tone[1]} 48%, ${tone[2]} 100%)`,
        boxShadow: `inset 0 -0.2667rem 0.5333rem rgba(0,0,0,0.18), inset 0 0.2rem 0.3333rem rgba(255,255,255,0.55), 0 0.6667rem 1.3333rem -0.4rem ${tone[1]}aa, 0 0 0 0.2667rem ${tone[1]}22`,
      }}
    >
      {children}
    </span>
  );
}
