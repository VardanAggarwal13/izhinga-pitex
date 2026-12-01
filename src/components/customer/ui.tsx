import type { ButtonHTMLAttributes, ReactNode } from "react";
import Link from "next/link";
import { Wordmark } from "@/components/ui/Wordmark";
import { Stepper, type Progress } from "./flow";
import { Skyline } from "./art";

export const WHEEL_COLORS: Record<string, string> = {
  MILES: "#1E88FF",
  RETRY: "#2B2E7E",
  GIFT: "#E91E8C",
  COUPON: "#8B3DE8",
  LUCKY: "#1DB36B",
};

/** The one primary action on a screen: blue to pink. */
export function GradientButton({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`btn-cta block mt-5 w-full ${className}`} />;
}

/** The spin call to action: purple to pink. */
export function HotButton({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`btn-cta purple block mt-5 w-full text-lg ${className}`} />;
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
    info: "bg-[#eaf4ff] text-[#24527f] border-[#1199ff]",
    warn: "bg-[#fff6e5] text-[#7a4f00] border-[#f5b942]",
    error: "bg-[#fdecf3] text-[#a0073f] border-[#ca0859]",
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
}: {
  children: ReactNode;
  step?: Progress;
  title?: ReactNode;
  subtitle?: ReactNode;
  hero?: ReactNode;
  /** Reserve room for a sticky bottom bar. */
  bottomSpace?: boolean;
}) {
  return (
    <div className="page-bg relative min-h-dvh overflow-hidden">
      <Skyline />
      <div className={`device relative z-10 mx-auto w-full max-w-[27.5rem] px-5 pt-[clamp(0.5rem,2svh,1rem)] md:max-w-[38.75rem] ${hero ? "lg:max-w-[67.5rem]" : ""}`}>
        <header className="flex justify-center">
          <Wordmark suffix="PITEX" />
        </header>
        {step ? <Stepper {...step} /> : null}
        {/* Phones and tablets: one column (title, picture, actions). Laptops and desktops: text and actions on the left, picture on the right. */}
        <div className={hero ? "lg:grid lg:grid-cols-2 lg:items-center lg:gap-x-14" : ""}>
        <div className={`mt-[clamp(0.5rem,2.4svh,1.25rem)] text-center ${hero ? "lg:col-start-1 lg:row-start-1 lg:self-end lg:text-left" : ""}`}>
          {title ? <h1 className="text-balance text-[clamp(1.35rem,6.2vw,1.65rem)] lg:text-3xl font-extrabold leading-[1.15] tracking-[-0.03em] text-[#14185A]">{title}</h1> : null}
          {subtitle ? <p className="mx-auto mt-1.5 max-w-[32ch] lg:mx-0 lg:max-w-[40ch] lg:text-base text-[0.9rem] font-medium leading-[1.55] text-[#3A3F86]">{subtitle}</p> : null}
        </div>
        {hero ? <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">{hero}</div> : null}
        <main className={`mt-[clamp(0.75rem,2.4svh,1.5rem)] ${bottomSpace ? "pb-32" : "pb-4"} ${hero ? "lg:col-start-1 lg:row-start-2 lg:self-start" : ""}`}>{children}</main>
        </div>
        <div className="pb-6" aria-hidden="true" />
      </div>
    </div>
  );
}

export const inputClass = "mt-1.5 min-h-[3.4rem] w-full rounded-2xl bg-white/90 px-4 text-base font-medium text-[#14185A] outline-none shadow-[0_0_0_1px_rgba(150,160,225,.45),0_10px_20px_-14px_rgba(76,56,180,.4)] placeholder:text-[#666CA3] focus:shadow-[0_0_0_2px_#7B4DFF,0_0_0_6px_rgba(123,77,255,.18)]";
export const labelClass = "mt-4 block text-sm font-bold text-[#14185A]";

/** Always-visible call to action pinned to the bottom of the phone screen. */
export function StickyCta({ children, note }: { children: ReactNode; note?: string }) {
  return (
    <div className="sticky-cta">
      <div>
        {children}
        {note ? <p className="mt-2.5 text-center text-xs text-[#4F559B]">{note}</p> : null}
      </div>
    </div>
  );
}
