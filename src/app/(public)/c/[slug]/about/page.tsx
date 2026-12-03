import { campaignHome } from "@/lib/client/paths";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Calendar, MapPin, Navigation, ShieldCheck, Sparkles, type LucideIcon } from "lucide-react";
import { Shell } from "@/components/customer/ui";
import { AboutDesktop } from "@/components/customer/AboutDesktop";

/*
 * About iZhinga. The wording follows the sections on the main iZhinga site (Meet iZhinga, Local Guru, Better bookings and
 * Live Travel Mode). The page is laid out as an itinerary: a dashed route runs down the page and each section is a stop on it.
 */
const APP_URL = "https://play.google.com/store/apps/details?id=com.izhinga.travel&hl=en_IN";
const SITE_URL = "https://izhinga.com";

const PILLS: { label: string; Icon: LucideIcon; tone: string }[] = [
  { label: "Plan with confidence", Icon: MapPin, tone: "bg-purple-50 text-purple-600" },
  { label: "Discover more", Icon: Sparkles, tone: "bg-pink-50 text-pink-600" },
  { label: "Travel with guidance", Icon: Calendar, tone: "bg-sky-50 text-sky-600" },
];

// A real sequence, so the numbers mean something.
const STEPS = [
  { title: "AI finds your fit", desc: "Your interests, persona and budget shape the choices." },
  { title: "A score explains the match", desc: "Understand why a recommendation is relevant." },
  { title: "Local expertise validates", desc: "Field information, expert review and approval." },
  { title: "Trust signals support the choice", desc: "Izhinga Rating and useful local insights." },
];

const H2 = "text-balance text-[1.35rem] font-extrabold leading-[1.15] tracking-[-0.02em] text-navy lg:text-[1.6rem]";
const BODY = "text-[0.9375rem] font-medium leading-[1.65] text-body";

/** One feature of iZhinga: a coloured icon tile with its name, then the content, in a single full-width card. */
function Feature({ Icon, name, tone, children }: { Icon: LucideIcon; name: string; tone: string; children: React.ReactNode }) {
  return (
    <li className="overflow-hidden rounded-[1.75rem] bg-white shadow-[0_18px_32px_-22px_rgba(76,56,180,0.5),0_0_0_1px_rgba(150,160,225,0.25)]">
      <div className="flex items-center gap-3 border-b border-line/70 bg-gradient-to-r from-blue-tint/70 to-white px-5 py-3.5">
        <span className={`grid size-10 shrink-0 place-items-center rounded-2xl text-white shadow-[0_8px_14px_-6px_rgba(76,56,180,0.55)] ${tone}`}>
          <Icon size={19} aria-hidden="true" />
        </span>
        <p className="text-[0.9375rem] font-extrabold text-navy">{name}</p>
      </div>
      <div className="px-5 pb-6 pt-5">{children}</div>
    </li>
  );
}

/** About iZhinga: its own page, opened from the landing screen. */
export default async function AboutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Shell wide active="about">
      <AboutDesktop homeHref={campaignHome(slug)} appUrl={APP_URL} siteUrl={SITE_URL} />
      {/* Phones and tablets: one column */}
      <div className="lg:hidden">
      <div>
        {/* Meet iZhinga */}
        <section aria-labelledby="meet-title" className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-navy via-[#34258f] to-brand-purple p-5 text-white shadow-[0_24px_44px_-22px_rgba(59,43,168,0.85)]">
          {/* The plane sits in its own row above the heading, so it can never run behind the words at any width */}
          <div className="relative -mt-1 flex items-start justify-between gap-3">
            <p className="pt-1 text-sm font-bold text-white/70">About iZhinga</p>
            <Image src="/brand/ref/pitex-plane-v2.webp" alt="" width={700} height={341} priority className="pointer-events-none -mr-3 -mt-2 w-[min(52%,13rem)] opacity-95" />
          </div>
          <h1 id="meet-title" className="t-display relative -mt-2 text-balance text-white">
            A better travel experience begins with the right companion.
          </h1>
          <p className="relative mt-3 text-[0.9375rem] font-medium leading-[1.65] text-white/80">
            iZhinga brings travel intelligence, trusted local knowledge, bookings and on-ground guidance together, so you can make more of every journey.
          </p>
          <div className="relative mt-5 flex flex-col gap-2.5 sm:flex-row">
            <a
              href={APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-pink to-brand-purple px-5 py-3 text-sm font-bold text-white shadow-[0_0_0_3px_rgba(255,255,255,0.3),0_12px_22px_-10px_rgba(240,39,143,0.9)]"
            >
              Get the App <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <a
              href={SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full border border-white/35 bg-white/10 px-5 py-3 text-sm font-semibold text-white"
            >
              Explore iZhinga
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
          <ul className="relative mt-5 grid grid-cols-3 gap-2">
            {PILLS.map(({ label, Icon, tone }) => (
              <li key={label} className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-1.5 py-3 text-center">
                <span className={`grid size-8 place-items-center rounded-full bg-white/95 ${tone}`}>
                  <Icon size={16} aria-hidden="true" />
                </span>
                <span className="text-balance text-[0.75rem] font-semibold leading-tight text-white">{label}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* What iZhinga offers */}
        <ul className="mt-6 space-y-4 lg:mt-1">
          <Feature Icon={ShieldCheck} name="Local Guru" tone="bg-gradient-to-br from-brand-blue to-brand-purple">
            <h2 className={H2}>AI curates. Humans validate.</h2>
            <p className={`${BODY} mt-2.5`}>A recommendation is only useful when there&apos;s a reason to trust it.</p>
            <p className={`${BODY} mt-2`}>
              iZhinga combines AI-led curation with Local Guru&apos;s structured human verification, helping you discover places with greater confidence. No paid reviews, only recommendations you can trust.
            </p>
            {/* A real sequence, so the numbers sit on a line that joins them */}
            <ol className="relative mt-5 space-y-4 before:absolute before:bottom-3 before:left-[0.9375rem] before:top-3 before:w-px before:bg-line">
              {STEPS.map((st, i) => (
                <li key={st.title} className="relative flex gap-3.5">
                  <span className="relative z-10 grid size-[1.875rem] shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-blue to-brand-purple text-[0.8125rem] font-extrabold text-white ring-4 ring-white">{i + 1}</span>
                  <span className="pt-0.5">
                    <b className="block text-[0.9375rem] font-bold leading-snug text-navy">{st.title}</b>
                    <span className="mt-0.5 block text-[0.875rem] leading-snug text-body">{st.desc}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Feature>

          <Feature Icon={Calendar} name="Better bookings" tone="bg-gradient-to-br from-brand-purple to-brand-pink">
            <h2 className={H2}>The booking is just the beginning. Experience the complete journey.</h2>
            <p className={`${BODY} mt-2.5`}>Most apps disappear after you pay. Discover how iZhinga stays with you before departure, along the way, and after you arrive.</p>
          </Feature>

          <Feature Icon={Navigation} name="Live Travel Mode" tone="bg-gradient-to-br from-brand-pink to-brand-purple">
            <h2 className={H2}>A companion for everything that happens along the way.</h2>
            <p className={`${BODY} mt-2.5`}>Questions, directions, local discoveries or a moment when you need help. Your companion stays with you through the journey.</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              <li className="inline-flex items-center gap-2 rounded-full bg-blue-tint px-3.5 py-2 text-sm font-bold text-navy">
                <ShieldCheck size={16} className="text-brand-blue" aria-hidden="true" /> Trusted local knowledge
              </li>
              <li className="inline-flex items-center gap-2 rounded-full bg-purple-tint px-3.5 py-2 text-sm font-bold text-navy">
                <Navigation size={16} className="text-brand-purple" aria-hidden="true" /> On-ground guidance
              </li>
            </ul>
          </Feature>
        </ul>
      </div>

      <Link href={campaignHome(slug)} className="btn-outline !flex mx-auto mb-24 mt-8 max-w-[27.5rem]">
        Back to PITEX
      </Link>
      </div>
    </Shell>
  );
}
