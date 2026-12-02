import Image from "next/image";
import { BRAND } from "@/lib/brand";
import { BALLS } from "@/lib/brand";
import Link from "next/link";
import { ArrowRight, Calendar, MapPin, Navigation, ShieldCheck, Sparkles, type LucideIcon } from "lucide-react";
import { SuitcaseArt, Star4 } from "@/components/customer/art";
import { GlossBall } from "@/components/customer/DesktopChrome";

/**
 * About iZhinga for laptops and desktops. Same visual language as the landing page: frosted glass cards, glossy
 * 3D icons, the suitcase and plane scene, and the purple closing banner.
 */

const GLASS =
  "rounded-[1.75rem] backdrop-blur-md shadow-[0_20px_40px_-24px_rgba(76,56,180,0.4),inset_0_1px_0_rgba(255,255,255,0.9),0_0_0_1px_rgba(255,255,255,0.7)] [background:radial-gradient(120%_140%_at_100%_100%,rgba(255,170,225,0.26),transparent_55%),radial-gradient(110%_130%_at_0%_0%,rgba(160,195,255,0.28),transparent_55%),rgba(255,255,255,0.64)]";

const PILLS: { label: string; Icon: LucideIcon }[] = [
  { label: "Plan with confidence", Icon: MapPin },
  { label: "Discover more", Icon: Sparkles },
  { label: "Travel with guidance", Icon: Calendar },
];

const FEATURES: { name: string; title: string; Icon: LucideIcon; tone: readonly [string, string, string]; body: string[] }[] = [
  {
    name: "Local Guru",
    title: "AI curates. Humans validate.",
    Icon: ShieldCheck,
    tone: BALLS.blue,
    body: [
      "A recommendation is only useful when there's a reason to trust it.",
      "iZhinga combines AI-led curation with Local Guru's structured human verification, helping you discover places with greater confidence. No paid reviews, only recommendations you can trust.",
    ],
  },
  {
    name: "Better bookings",
    title: "The booking is just the beginning. Experience the complete journey.",
    Icon: Calendar,
    tone: BALLS.purple,
    body: ["Most apps disappear after you pay. Discover how iZhinga stays with you before departure, along the way, and after you arrive."],
  },
  {
    name: "Live Travel Mode",
    title: "A companion for everything that happens along the way.",
    Icon: Navigation,
    tone: BALLS.pink,
    body: ["Questions, directions, local discoveries or a moment when you need help. Your companion stays with you through the journey."],
  },
];

// A real sequence, so the numbers mean something.
const STEPS = [
  { title: "AI finds your fit", desc: "Your interests, persona and budget shape the choices." },
  { title: "A score explains the match", desc: "Understand why a recommendation is relevant." },
  { title: "Local expertise validates", desc: "Field information, expert review and approval." },
  { title: "Trust signals support the choice", desc: "Izhinga Rating and useful local insights." },
];

export function AboutDesktop({ homeHref, appUrl, siteUrl }: { homeHref: string; appUrl: string; siteUrl: string }) {
  return (
    <div className="hidden lg:block">
      {/* Hero */}
      <section className="grid grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] items-center gap-x-10">
        <div>
          <span className="inline-flex rounded-full bg-white/80 px-4 py-2 text-[0.875rem] font-bold tracking-wide text-brand-purple shadow-[0_0_0_1px_rgba(150,160,225,0.4)]">ABOUT iZHINGA</span>
          <h1 className="t-display mt-5 text-balance text-navy">
            A better travel experience begins with the <span className="grad-text">right companion.</span>
          </h1>
          <p className="mt-4 max-w-[46ch] text-[clamp(1rem,1.15vw,1.2rem)] font-medium leading-[1.65] text-body">
            iZhinga brings travel intelligence, trusted local knowledge, bookings and on-ground guidance together, so you can make more of every journey.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a href={appUrl} target="_blank" rel="noopener noreferrer" className="btn-cta !inline-flex w-auto min-w-[14rem] items-center justify-center gap-2 px-8">
              Get the App <ArrowRight size={20} aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <a
              href={siteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-14 items-center justify-center rounded-full bg-white/85 px-8 text-[1.0625rem] font-bold text-navy shadow-[0_0_0_1px_rgba(150,160,225,0.45),0_12px_22px_-14px_rgba(76,56,180,0.4)] transition-colors hover:text-brand-purple"
            >
              Explore iZhinga
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
          <ul className="mt-6 flex flex-wrap gap-2.5">
            {PILLS.map(({ label, Icon }) => (
              <li key={label} className="inline-flex items-center gap-2 rounded-full bg-white/80 py-1.5 pl-1.5 pr-4 text-sm font-semibold text-body shadow-[0_0_0_1px_rgba(150,160,225,0.35)]">
                <span className="grid size-7 place-items-center rounded-full bg-purple-tint text-brand-purple">
                  <Icon size={15} aria-hidden="true" />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto aspect-[1.15] w-full max-w-[34rem]">
          <div aria-hidden="true" className="absolute left-1/2 top-1/2 size-[96%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,.95)_0%,rgba(190,170,255,.32)_58%,transparent_100%)]" />
          <Star4 className="twinkle absolute left-[6%] top-[14%] size-6" color={BRAND.sky} />
          <Star4 className="twinkle absolute right-[6%] top-[40%] size-5 [animation-delay:1s]" color={BRAND.pink} />
          <Image src="/brand/ref/pitex-plane-v2.webp" alt="" width={700} height={341} className="absolute right-[2%] top-[2%] z-20 w-[44%]" />
          <div className="bob absolute inset-x-0 bottom-0 top-[10%] mx-auto w-[56%]">
            <SuitcaseArt />
          </div>
        </div>
      </section>

      {/* The three features */}
      <section aria-label="What iZhinga does" className="mt-[clamp(1.5rem,3.5svh,2.75rem)] grid grid-cols-3 gap-6">
        {FEATURES.map(({ name, title, Icon, tone, body }) => (
          <article key={name} className={`${GLASS} flex flex-col p-[clamp(1.5rem,2.2vw,2.25rem)]`}>
            <div className="flex items-center gap-3.5">
              <GlossBall tone={tone}>
                <Icon size={22} aria-hidden="true" />
              </GlossBall>
              <p className="text-[1.0625rem] font-extrabold text-brand-blue">{name}</p>
            </div>
            <h2 className="t-h2 mt-4 text-balance text-navy">{title}</h2>
            <div className="mt-3 space-y-2.5 text-[0.9375rem] font-medium leading-[1.65] text-body">
              {body.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </article>
        ))}
      </section>

      {/* How Local Guru validates: a true sequence */}
      <section aria-labelledby="validate-title" className={`${GLASS} mt-6 p-[clamp(1.5rem,2.4vw,2.5rem)]`}>
        <h2 id="validate-title" className="t-h2 text-navy">
          How a recommendation <span className="grad-text">earns your trust</span>
        </h2>
        <ol className="mt-6 grid grid-cols-4 gap-x-[clamp(2rem,3vw,3rem)]">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative flex items-start gap-4">
              <GlossBall tone={[BALLS.blue, BALLS.purple, BALLS.pink, BALLS.blue][i]} size="2.75rem">
                {i + 1}
              </GlossBall>
              <span>
                <b className="block text-[1.0625rem] font-extrabold leading-snug text-navy">{s.title}</b>
                <span className="mt-1 block text-[0.9375rem] font-medium leading-snug text-body">{s.desc}</span>
              </span>
              {i < STEPS.length - 1 ? (
                <ArrowRight aria-hidden="true" className="absolute -right-[clamp(1.6rem,2.4vw,2.4rem)] top-3 w-[clamp(1.5rem,2.4vw,2.4rem)] px-1 text-brand-purple" size={22} />
              ) : null}
            </li>
          ))}
        </ol>
      </section>

      {/* Closing banner */}
      <section aria-label="Join the campaign" className="relative mt-6 flex items-center justify-between gap-8 overflow-hidden rounded-[2rem] bg-gradient-to-r from-navy to-brand-purple px-[clamp(1.75rem,3.5vw,3.5rem)] py-7 text-white shadow-[0_24px_44px_-22px_rgba(59,43,168,0.8)]">
        <Image src="/brand/ref/pitex-skyline.webp" alt="" width={1400} height={180} className="pointer-events-none absolute bottom-0 left-0 h-[88%] w-auto max-w-[22%] object-cover object-left opacity-90 [mask-image:linear-gradient(90deg,#000_70%,transparent)]" />
        <h2 className="relative t-h2 ml-[clamp(0rem,15vw,17rem)] max-w-[22ch]">
          Ready to spin, win and explore with <span className="text-brand-blue">iZhinga</span>?
        </h2>
        <Link href={homeHref} className="relative inline-flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-pink to-brand-pink px-8 text-[1.0625rem] font-bold text-white shadow-[0_0_0_3px_rgba(255,255,255,0.35),0_14px_26px_-12px_rgba(240,39,143,0.9)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
          Back to PITEX <ArrowRight size={20} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
