import { campaignHome } from "@/lib/client/paths";
import Link from "next/link";
import { ArrowRight, Calendar, MapPin, Navigation, ShieldCheck, Sparkles, type LucideIcon } from "lucide-react";
import { Shell } from "@/components/customer/ui";

/*
 * About iZhinga. The wording and structure follow the sections on the main iZhinga site
 * (Meet iZhinga, Local Guru, Better bookings and Live Travel Mode), in the same typography.
 */
const APP_URL = "https://play.google.com/store/apps/details?id=com.izhinga.travel&hl=en_IN";
const SITE_URL = "https://izhinga.com";

const PILLS: { label: string; Icon: LucideIcon; tone: string }[] = [
  { label: "Plan with confidence", Icon: MapPin, tone: "bg-purple-50 text-purple-500" },
  { label: "Discover more", Icon: Sparkles, tone: "bg-pink-50 text-pink-500" },
  { label: "Travel with guidance", Icon: Calendar, tone: "bg-sky-50 text-sky-500" },
];

const STEPS = [
  { num: "01", title: "AI finds your fit", desc: "Your interests, persona and budget shape the choices." },
  { num: "02", title: "A score explains the match", desc: "Understand why a recommendation is relevant." },
  { num: "03", title: "Local expertise validates", desc: "Field information, expert review and approval." },
  { num: "04", title: "Trust signals support the choice", desc: "Izhinga Rating and useful local insights." },
];

/** The small pill above each section heading, as on the main site. */
function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-[#1199FF]/20 bg-white/80 px-3.5 py-1.5 text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-[#0A6CCB] shadow-[0_2px_10px_-4px_rgba(17,153,255,0.25)]">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-[#1199FF] to-[#FD29BA]" />
      {children}
    </span>
  );
}

/** Brand-gradient accent text used for the last line of each heading. */
function Accent({ children }: { children: React.ReactNode }) {
  return <span className="bg-gradient-to-r from-[#1199FF] via-[#7C5CFF] to-[#FD29BA] bg-clip-text text-transparent">{children}</span>;
}

const H2 = "text-balance text-[1.65rem] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#14185A]";
const LEAD = "text-[0.9375rem] font-medium leading-[1.7] text-[#3A3F86]";

/** About iZhinga: its own page, opened from the landing screen. */
export default async function AboutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Shell>
      {/* Meet iZhinga */}
      <section className="text-center" aria-labelledby="meet-title">
        <Eyebrow>Meet iZhinga · Your travel companion</Eyebrow>
        <h1 id="meet-title" className={`${H2} mt-5`}>
          A better travel experience begins with the right <Accent>companion.</Accent>
        </h1>
        <p className={`${LEAD} mx-auto mt-4 max-w-[34ch]`}>
          iZhinga brings travel intelligence, trusted local knowledge, bookings and on-ground guidance together, so you can make more of every journey.
        </p>
        <div className="mt-6 flex flex-col items-stretch gap-2.5">
          <a
            href={APP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#0EA5E9] via-[#8B5CF6] to-[#F43F5E] px-5 py-3 text-sm font-bold text-white shadow-sm shadow-purple-500/20"
          >
            Get the App <ArrowRight size={15} strokeWidth={2.4} aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a
            href={SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-slate-200/70 bg-white/90 px-5 py-3 text-sm font-semibold text-[#2B3170]"
          >
            Explore iZhinga
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
        <ul className="mx-auto mt-5 grid max-w-[22rem] grid-cols-3 gap-2 text-[0.6875rem] font-semibold leading-tight text-[#3A3F86]">
          {PILLS.map(({ label, Icon, tone }) => (
            <li key={label} className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200/60 bg-white/80 px-1.5 py-2.5 text-center shadow-2xs">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full ${tone}`}>
                <Icon size={14} aria-hidden="true" />
              </span>
              <span className="flex min-h-[2.3em] items-center justify-center">{label}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Local Guru */}
      <section className="mt-14" aria-labelledby="guru-title">
        <div className="text-center">
          <Eyebrow>Local Guru</Eyebrow>
          <h2 id="guru-title" className={`${H2} mt-5`}>
            AI curates. <br />
            <Accent>Humans validate.</Accent>
          </h2>
          <p className={`${LEAD} mx-auto mt-4 max-w-[34ch] text-balance`}>A recommendation is only useful when there&apos;s a reason to trust it.</p>
          <p className={`${LEAD} mx-auto mt-3 max-w-[36ch] text-balance`}>
            iZhinga combines AI-led curation with Local Guru&apos;s structured human verification, helping you discover places with greater confidence. No paid reviews, only
            recommendations you can trust.
          </p>
        </div>
        <ol className="mt-6 grid grid-cols-2 gap-2.5">
          {STEPS.map((s) => (
            <li key={s.num} className="flex flex-col items-start gap-2.5 rounded-2xl border border-slate-200/70 bg-white/80 p-3.5 shadow-[0_4px_14px_-8px_rgba(17,153,255,0.25)]">
              <span className="flex size-8 items-center justify-center rounded-full border border-blue-100/70 bg-blue-50/90 text-xs font-bold text-[#0A6CCB]">{s.num}</span>
              <div>
                <b className="block text-sm font-bold leading-snug text-[#14185A]">{s.title}</b>
                <small className="mt-1 block text-xs leading-normal text-[#3A3F86]">{s.desc}</small>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Better bookings */}
      <section className="mt-14 text-center" aria-labelledby="bookings-title">
        <Eyebrow>Better bookings</Eyebrow>
        <h2 id="bookings-title" className={`${H2} mt-5`}>
          The booking is just the beginning. <br />
          <Accent>Experience the complete journey.</Accent>
        </h2>
        <p className={`${LEAD} mx-auto mt-4 max-w-[34ch] text-balance`}>
          Most apps disappear after you pay. Discover how iZhinga stays with you before departure, along the way, and after you arrive.
        </p>
      </section>

      {/* Live Travel Mode */}
      <section className="mt-14 text-center" aria-labelledby="live-title">
        <Eyebrow>Live Travel Mode</Eyebrow>
        <h2 id="live-title" className={`${H2} mt-5`}>
          A companion for everything that happens <Accent>along the way.</Accent>
        </h2>
        <p className={`${LEAD} mx-auto mt-4 max-w-[34ch] text-balance`}>
          Questions, directions, local discoveries or a moment when you need help. Your companion stays with you through the journey.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-2.5 text-left">
          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/70 bg-white/80 p-3.5 text-sm font-bold text-[#14185A]">
            <ShieldCheck size={18} className="shrink-0 text-[#1199FF]" aria-hidden="true" /> Trusted local knowledge
          </div>
          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/70 bg-white/80 p-3.5 text-sm font-bold text-[#14185A]">
            <Navigation size={18} className="shrink-0 text-[#7C5CFF]" aria-hidden="true" /> On-ground guidance
          </div>
        </div>
      </section>

      <Link href={campaignHome(slug)} className="btn-outline mt-12">
        Back to PITEX
      </Link>
    </Shell>
  );
}
