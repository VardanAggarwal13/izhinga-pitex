import Image from "next/image";
import { BALLS } from "@/lib/brand";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Shell } from "@/components/customer/ui";
import { GlossBall } from "@/components/customer/DesktopChrome";

export type LegalSection = { title: string; body: ReactNode };

/**
 * Shared frame for the campaign terms and the privacy notice. A frosted heading card with a 3D picture, numbered
 * clauses (so people can refer to a clause by number) packed into two columns on laptops and desktops, and the purple
 * closing banner used on the other pages.
 */

const GLASS =
  "rounded-3xl backdrop-blur-md shadow-[0_20px_40px_-26px_rgba(76,56,180,0.4),inset_0_1px_0_rgba(255,255,255,0.9),0_0_0_1px_rgba(255,255,255,0.75)] [background:radial-gradient(120%_140%_at_100%_100%,rgba(255,170,225,0.18),transparent_55%),radial-gradient(110%_130%_at_0%_0%,rgba(160,195,255,0.22),transparent_55%),rgba(255,255,255,0.78)]";

export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: LegalSection[] }) {
  const isTerms = title.toLowerCase().includes("term");
  const art = isTerms ? { src: "/brand/ref/pitex-step-activities-v2.webp", w: 640, h: 906 } : { src: "/brand/ref/pitex-step-register-v2.webp", w: 640, h: 989 };
  return (
    <Shell wide panel={false}>
      <div className="mx-auto max-w-[52rem]">
        {/* Heading card */}
        <header className={`${GLASS} flex items-center justify-between gap-6 px-6 py-6 sm:px-10 sm:py-8`}>
          <div className="min-w-0">
            <span className="inline-flex rounded-full bg-white/80 px-3.5 py-1.5 text-[0.8125rem] font-bold tracking-wide text-brand-purple shadow-[0_0_0_1px_rgba(150,160,225,0.4)]">
              {isTerms ? "THE RULES" : "YOUR DATA"}
            </span>
            <h1 className="t-h1 mt-3 text-balance text-navy">{title}</h1>
            <p className="mt-2 max-w-[44ch] text-[0.9375rem] font-medium leading-[1.6] text-body lg:text-[1.0625rem]">{intro}</p>
          </div>
          <Image src={art.src} alt="" width={art.w} height={art.h} className="h-[clamp(5.5rem,22vw,7rem)] w-auto shrink-0 drop-shadow-[0_14px_16px_rgba(76,56,180,0.22)] lg:h-[12rem] lg:-my-3" priority />
        </header>

        {/* Clauses: one under another, in order */}
        <div className="mt-5">
          {sections.map((s, i) => (
            <section key={s.title} id={`clause-${i + 1}`} aria-labelledby={`clause-title-${i + 1}`} className={`${GLASS} mb-4 p-5 sm:p-6 lg:mb-5 lg:p-7`}>
              <div className="flex items-center gap-3.5">
                <GlossBall tone={BALLS.blue} size="2.5rem">
                  <span className="text-[1rem]">{i + 1}</span>
                </GlossBall>
                <h2 id={`clause-title-${i + 1}`} className="t-h3 text-navy">
                  {s.title}
                </h2>
              </div>
              <div className="mt-3.5 space-y-2.5 text-[0.9375rem] leading-[1.7] text-body sm:pl-[3.5rem] [&_li]:ml-4 [&_li]:list-disc [&_ul]:space-y-1.5">{s.body}</div>
            </section>
          ))}
        </div>

        {/* Closing banner */}
        <section className="relative mt-2 flex flex-col items-start justify-between gap-5 overflow-hidden rounded-[2rem] bg-gradient-to-r from-navy to-brand-purple px-6 py-6 text-white shadow-[0_24px_44px_-22px_rgba(59,43,168,0.8)] sm:flex-row sm:items-center sm:px-10 lg:py-7">
          <Image src="/brand/ref/pitex-skyline.webp" alt="" width={1400} height={180} className="pointer-events-none absolute bottom-0 left-0 hidden h-[88%] w-auto max-w-[22%] object-cover object-left opacity-90 [mask-image:linear-gradient(90deg,#000_70%,transparent)] lg:block" />
          <div className="relative lg:ml-[clamp(0rem,12vw,13rem)]">
            <h2 className="t-h2">Ready to spin and win at PITEX?</h2>
            <Link href={isTerms ? "/privacy" : "/terms"} className="mt-1.5 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-white/85 underline-offset-2 hover:text-white hover:underline">
              Also read the {isTerms ? "Privacy Notice" : "Campaign Terms"} <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <Link
            href="/"
            className="relative inline-flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-pink to-brand-pink px-8 text-[1.0625rem] font-bold text-white shadow-[0_0_0_3px_rgba(255,255,255,0.35),0_14px_26px_-12px_rgba(240,39,143,0.9)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Back to PITEX <ArrowRight size={20} aria-hidden="true" />
          </Link>
        </section>
      </div>
    </Shell>
  );
}
