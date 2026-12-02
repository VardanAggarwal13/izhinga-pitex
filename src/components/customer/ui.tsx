import type { ButtonHTMLAttributes, ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import Link from "next/link";
import { Wordmark } from "@/components/ui/Wordmark";
import { Stepper, type Progress } from "./flow";
import { Skyline } from "./art";
import { DesktopHeader, DesktopWaves, type NavKey } from "./DesktopChrome";

export const WHEEL_COLORS: Record<string, string> = {
  MILES: BRAND.blue,
  RETRY: BRAND.navy,
  GIFT: BRAND.pink,
  COUPON: BRAND.purple,
  LUCKY: BRAND.aqua,
};

/** The one primary action on a screen: blue to pink. */
export function GradientButton({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`btn-cta block mt-5 w-full ${className}`} />;
}

export function GradientLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={`btn-cta block mt-5 w-full ${className}`}>
      {children}
    </Link>
  );
}

export function GhostButton({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`btn-outline block mt-3 w-full ${className}`} />;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`card-3d p-5 ${className}`}>{children}</section>;
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" | "error" }) {
  const tones = {
    info: "bg-blue-tint text-navy border-brand-blue",
    warn: "bg-warn-tint text-warn-ink border-warn",
    error: "bg-pink-tint text-danger-ink border-danger",
  } as const;
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-xl border-l-4 p-3 text-sm leading-relaxed ${tones[tone]}`}>
      {children}
    </p>
  );
}

/**
 * Participant screen frame: logo pill, three-stage progress, centred title, then the content.
 * The column is 440px wide, matching a phone, and stays centred on larger screens.
 */
export function Shell({
  children,
  step,
  title,
  subtitle,
  hero,
  bottomSpace = false,
  wide = false,
  active,
  base = "",
  panel,
}: {
  children: ReactNode;
  step?: Progress;
  title?: ReactNode;
  subtitle?: ReactNode;
  hero?: ReactNode;
  /** Reserve room for a sticky bottom bar. */
  bottomSpace?: boolean;
  /** Let the column grow on laptops and desktops (for pages that lay out in two columns). */
  wide?: boolean;
  /** Which menu item to highlight in the desktop menu bar. */
  active?: NavKey;
  /** Campaign path prefix for the menu links ("" for the default campaign). */
  base?: string;
  /** Desktop only: put the content in a frosted glass panel. On by default for single-column pages. */
  panel?: boolean;
}) {
  const inPanel = panel ?? (!hero && !wide);
  return (
    <div className="page-bg page-calm relative min-h-dvh overflow-hidden">
      <div className="lg:hidden [@media(max-height:42em)]:hidden">
        <Skyline />
      </div>
      <DesktopWaves className="opacity-40" />
      <div className="device relative z-10 mx-auto w-full max-w-[27.5rem] px-5 pt-[clamp(0.5rem,2svh,1rem)] md:max-w-[38.75rem] md:pt-6 lg:max-w-[112rem]">
        <div className="hidden lg:block">
          <DesktopHeader base={base} active={active} />
        </div>
        <header className="flex justify-center lg:hidden">
          <Wordmark suffix="PITEX" />
        </header>
        {step ? <Stepper {...step} /> : null}
        {/* Phones and tablets: one column (title, picture, actions). Laptops and desktops: text and actions on the left, picture on the right. */}
        <div className={`lg:mx-auto lg:mt-5 ${hero ? "lg:grid lg:max-w-[75rem] lg:grid-cols-2 lg:items-center lg:gap-x-14" : wide ? "lg:max-w-[80rem]" : "lg:max-w-[36rem]"}`}>
        <div className={`mt-[clamp(0.5rem,2.4svh,1.25rem)] text-center ${hero ? "lg:col-start-1 lg:row-start-1 lg:self-end lg:text-left" : ""}`}>
          {title ? <h1 className="t-h1 text-balance text-navy">{title}</h1> : null}
          {subtitle ? <p className={`mx-auto mt-1.5 max-w-[32ch] lg:text-base text-[0.9rem] ${hero ? "lg:mx-0 lg:max-w-[40ch]" : "lg:max-w-[48ch]"} font-medium leading-[1.55] text-body`}>{subtitle}</p> : null}
        </div>
        {hero ? <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">{hero}</div> : null}
        <main className={`mt-[clamp(0.75rem,2.4svh,1.5rem)] ${bottomSpace ? "pb-32" : "pb-4"} ${hero ? "lg:col-start-1 lg:row-start-2 lg:self-start" : ""} ${inPanel ? "lg:rounded-3xl lg:border lg:border-line lg:bg-white lg:px-8 lg:py-7 lg:shadow-[0_12px_36px_rgba(15,23,42,0.045)]" : ""}`}>{children}</main>
        </div>
        <div className="pb-6 lg:pb-2" aria-hidden="true" />
      </div>
    </div>
  );
}

export { inputClass, labelClass } from "@/components/ui/form";

/** A grey-blue placeholder block that shimmers while content loads. Size it with classes (rem, % or svh). */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`skeleton rounded-2xl ${className}`} />;
}

/** Placeholder for a list of cards (activities, rewards) while the data loads. */
export function SkeletonCards({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="space-y-3">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl bg-white/80 p-4 shadow-[0_0_0_1px_rgba(226,232,240,0.95)]">
          <Skeleton className="size-11 shrink-0 !rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-3/5 !rounded-full" />
            <Skeleton className="h-3 w-4/5 !rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * A short confirmation that slides up from the bottom of the screen (screen readers hear it too).
 * Show it by setting `message`, and clear it again after a few seconds.
 */
export function Toast({ message }: { message: string | null }) {
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-4">
      {message ? (
        <p className="toast-in max-w-[min(100%,26rem)] rounded-full bg-navy px-5 py-3 text-center text-[0.9375rem] font-semibold text-white shadow-[0_18px_34px_-14px_rgba(20,24,90,0.7)]">{message}</p>
      ) : null}
    </div>
  );
}
