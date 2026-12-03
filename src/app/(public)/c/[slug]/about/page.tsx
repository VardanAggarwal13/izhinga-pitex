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

/** One stop on the route: a round marker on the dashed line, the feature name, then its content. */
function Stop({ Icon, name, tone, children }: { Icon: LucideIcon; name: string; tone: string; children: React.ReactNode }) {
  return (
    <li className="relative pb-6 pl-[3.25rem] last:pb-0">
      <span className={`absolute left-0 top-0 grid size-10 place-items-center rounded-full text-white shadow-[0_6px_14px_-4px_rgba(76,56,180,0.45)] ring-4 ring-surface ${tone}`}>
        <Icon size={18} aria-hidden="true" />
      </span>
      <p className="text-sm font-bold text-brand-blue">{name}</p>
      <div className="mt-1.5 rounded-3xl bg-white/90 p-4 shadow-[0_16px_28px_-20px_rgba(76,56,180,0.45),0_0_0_1px_rgba(150,160,225,0.22)]">{children}</div>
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
          <Image src="/brand/ref/pitex-plane-v2.webp" alt="" width={700} height={341} priority className="pointer-events-none absolute -right-3 -top-1 w-[46%] opacity-95" />
          <p className="relative text-sm font-bold text-white/70">About iZhinga</p>
          <h1 id="meet-title" className="t-display relative mt-2 max-w-[15ch] text-balance text-white">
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
          <ul className="relative mt-4 flex flex-wrap gap-2">
            {PILLS.map(({ label, Icon, tone }) => (
              <li key={label} className="inline-flex items-center gap-1.5 rounded-full bg-white/95 py-1 pl-1 pr-3 text-xs font-semibold text-navy">
                <span className={`grid size-6 place-items-center rounded-full ${tone}`}>
                  <Icon size={13} aria-hidden="true" />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </section>

        {/* The route */}
        <ol className="relative mt-10 before:absolute before:bottom-6 before:left-[1.2rem] before:top-6 before:w-0 before:border-l-2 before:border-dashed before:border-line lg:mt-1">
          <Stop Icon={ShieldCheck} name="Local Guru" tone="bg-gradient-to-br from-brand-blue to-brand-purple">
            <h2 className={H2}>AI curates. Humans validate.</h2>
            <p className={`${BODY} mt-2`}>A recommendation is only useful when there&apos;s a reason to trust it.</p>
            <p className={`${BODY} mt-2`}>
              iZhinga combines AI-led curation with Local Guru&apos;s structured human verification, helping you discover places with greater confidence. No paid reviews, only recommendations you can trust.
            </p>
            <ol className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-3 rounded-2xl border border-line bg-white/85 p-3.5">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-blue-tint text-xs font-extrabold text-brand-blue">{i + 1}</span>
                  <span>
                    <b className="block text-sm font-bold leading-snug text-navy">{s.title}</b>
                    <span className="mt-0.5 block text-[0.8125rem] leading-snug text-body">{s.desc}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Stop>

          <Stop Icon={Calendar} name="Better bookings" tone="bg-gradient-to-br from-brand-purple to-brand-pink">
            <h2 className={H2}>The booking is just the beginning. Experience the complete journey.</h2>
            <p className={`${BODY} mt-2`}>Most apps disappear after you pay. Discover how iZhinga stays with you before departure, along the way, and after you arrive.</p>
          </Stop>

          <Stop Icon={Navigation} name="Live Travel Mode" tone="bg-gradient-to-br from-brand-pink to-brand-purple">
            <h2 className={H2}>A companion for everything that happens along the way.</h2>
            <p className={`${BODY} mt-2`}>Questions, directions, local discoveries or a moment when you need help. Your companion stays with you through the journey.</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              <li className="inline-flex items-center gap-2 rounded-full border border-line bg-white/85 px-3.5 py-2 text-sm font-bold text-navy">
                <ShieldCheck size={16} className="text-brand-blue" aria-hidden="true" /> Trusted local knowledge
              </li>
              <li className="inline-flex items-center gap-2 rounded-full border border-line bg-white/85 px-3.5 py-2 text-sm font-bold text-navy">
                <Navigation size={16} className="text-brand-purple" aria-hidden="true" /> On-ground guidance
              </li>
            </ul>
          </Stop>
        </ol>
      </div>

      <Link href={campaignHome(slug)} className="btn-outline !flex mx-auto mt-10 max-w-[27.5rem]">
        Back to PITEX
      </Link>
      </div>
    </Shell>
  );
}
