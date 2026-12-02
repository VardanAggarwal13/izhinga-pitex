import Image from "next/image";
import { BRAND } from "@/lib/brand";
import Link from "next/link";
import { ArrowRight, MapPin, ShieldCheck, Zap, type LucideIcon } from "lucide-react";
import { DesktopHeader, DesktopWaves } from "@/components/customer/DesktopChrome";
import { RewardArt, Star4, SuitcaseArt } from "@/components/customer/art";
import { REWARD_COPY } from "@/components/customer/rewardCopy";
import { Notice } from "@/components/customer/ui";
import { BALLS } from "@/lib/brand";

/**
 * The landing page for laptops and desktops (from 1024px wide). Phones and tablets keep the single-column layout.
 * Top to bottom: a floating menu bar, the hero with the rewards panel, the three steps, and a closing call to action.
 */

const STEPS: { title: string; text: string; art: { src: string; w: number; h: number }; ball: readonly [string, string, string] }[] = [
  { title: "Register", text: "Sign up with your name and your email or mobile number, or continue with Google.", art: { src: "/brand/ref/pitex-step-register-v2.webp", w: 640, h: 989 }, ball: BALLS.blue },
  { title: "Stay Connected", text: "Follow iZhinga on Instagram and Facebook, download and register on the app, and share a review.", art: { src: "/brand/ref/pitex-step-activities-v2.webp", w: 640, h: 906 }, ball: BALLS.purple },
  { title: "Spin & Win", text: "Once you're eligible, spin the wheel to win exciting rewards and claim them at our stall.", art: { src: "/brand/ref/pitex-step-spin-v2.webp", w: 640, h: 684 }, ball: BALLS.pink },
];

const PROMISES: { label: [string, string]; Icon: LucideIcon }[] = [
  { label: ["Quick &", "Easy Process"], Icon: Zap },
  { label: ["Exciting", "Rewards"], Icon: ShieldCheck },
  { label: ["Visit Us at", "iZhinga Stall"], Icon: MapPin },
];

export function DesktopLanding({
  base,
  registerHref,
  live,
  status,
  rewardKeys,
  termsHref,
  privacyHref,
}: {
  base: string;
  registerHref: string;
  live: boolean;
  status: string;
  startAt: string | null;
  endAt: string | null;
  rewardKeys: string[];
  termsHref: string;
  privacyHref: string;
}) {
  const rewards = REWARD_COPY.filter((r) => rewardKeys.includes(r.key));

  return (
    <div className="page-bg relative hidden min-h-dvh overflow-hidden lg:block">
      <DesktopWaves />
      <div className="relative z-10 mx-auto w-full max-w-[112rem] px-[clamp(1.5rem,2.8vw,3rem)] pb-10 pt-5">
        {/* Menu bar */}
        <DesktopHeader base={base} active="campaign" onLanding />

        {/* Hero */}
        <section id="top" className="mt-[clamp(1rem,2.5svh,2rem)] grid grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] items-center gap-x-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.1fr)_minmax(34rem,1.4fr)]">
          <div>
            <span className="inline-flex rounded-full bg-white/80 px-4 py-2 text-[0.875rem] font-bold tracking-wide text-brand-purple shadow-[0_0_0_1px_rgba(150,160,225,0.4)]">PITEX CAMPAIGN</span>
            <h1 className="t-display mt-5 whitespace-nowrap text-navy">
              Welcome to iZhinga at <span className="grad-text relative block w-fit text-[1.25em] font-black leading-[1.05]">PITEX!<svg viewBox="0 0 120 12" aria-hidden="true" className="absolute -bottom-2 left-0 h-3 w-[78%]"><path d="M2 8 C 30 2, 70 2, 118 7" fill="none" stroke={BRAND.pink} strokeWidth="3" strokeLinecap="round" /></svg></span>
            </h1>
            <p className="mt-4 max-w-[34ch] text-[clamp(1.0625rem,1.15vw,1.3rem)] font-medium leading-[1.6] text-body">
              Discover a Smarter Way to Plan, Book &amp; Explore Your Journeys.
            </p>
            <p className="mt-2 max-w-[34ch] text-[clamp(1.0625rem,1.15vw,1.3rem)] font-bold leading-[1.5] text-navy">One App. More Possibilities. Less Travel Stress.</p>
            {live ? (
              <Link href={registerHref} className="btn-cta mt-7 !inline-flex w-auto min-w-[15rem] gap-2 px-8">
                Get Started <ArrowRight size={20} aria-hidden="true" />
              </Link>
            ) : (
              <div className="mt-7 max-w-[26rem]">
                <Notice tone="warn">{status === "ended" ? "This campaign has ended. Thank you for visiting!" : "This campaign isn't open yet. Please check back soon."}</Notice>
              </div>
            )}
            <p className="mt-3 text-sm font-medium text-body">One spin per participant</p>
          </div>

          <div className="relative">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="absolute left-1/2 top-1/2 h-[104%] w-[104%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,.95)_0%,rgba(190,170,255,.32)_58%,rgba(255,196,232,.14)_80%,transparent_100%)]" />
              <Star4 className="twinkle absolute left-[4%] top-[14%] size-6" color={BRAND.sky} />
              <Star4 className="twinkle absolute right-[2%] top-[34%] size-5 [animation-delay:1s]" color={BRAND.pink} />
              <Star4 className="twinkle absolute bottom-[18%] left-[2%] size-4 [animation-delay:1.8s]" color={BRAND.purple} />
            </div>
            <svg viewBox="0 0 320 140" className="absolute -top-2 right-[2%] h-auto w-[70%]" aria-hidden="true">
              <path d="M6 132 C 70 126, 128 84, 186 58" fill="none" stroke={BRAND.purple} strokeOpacity=".5" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="2 9" />
            <g transform="translate(190 36) rotate(-18)"><path d="M0 8 L46 0 L58 6 L46 12 Z" fill="#fff" stroke={BRAND.faint} strokeWidth="1.2" /><path d="M16 6 L28 -12 L34 -11 L28 5 Z" fill={BRAND.blueTint} stroke={BRAND.faint} strokeWidth="1.2" /><path d="M16 10 L28 26 L34 25 L28 9 Z" fill={BRAND.blueTint} stroke={BRAND.faint} strokeWidth="1.2" /><path d="M46 0 L58 6 L54 2 Z" fill="#7B4DFF" /></g>
            </svg>
            <Image src="/brand/ref/pitex-venue-v2.webp" alt="" width={1000} height={677} className="absolute bottom-[10%] right-0 z-0 w-[52%]" />
            <Image src="/brand/ref/pitex-plane-v2.webp" alt="" width={700} height={341} className="absolute left-[46%] top-[-4%] z-20 w-[32%]" />
            <div className="relative z-10 bob mr-auto max-w-[min(56%,24rem)]">
              <SuitcaseArt />
            </div>
          </div>

          {/* Rewards panel: beside the picture on wide screens, below on laptops */}
          <aside id="rewards" aria-labelledby="rewards-title" className="col-span-2 mt-5 scroll-mt-6 rounded-[1.75rem] p-6 backdrop-blur-md shadow-[0_20px_44px_-24px_rgba(76,56,180,0.4),inset_0_1px_0_rgba(255,255,255,0.9),0_0_0_1px_rgba(255,255,255,0.7)] [background:radial-gradient(100%_120%_at_100%_0%,rgba(255,175,225,0.3),transparent_60%),radial-gradient(100%_120%_at_0%_100%,rgba(170,190,255,0.3),transparent_60%),rgba(255,255,255,0.66)] xl:col-span-1 xl:mt-0">
            <div className="flex items-center gap-3">
              <RewardArt kind="GIFT" size={56} />
              <h2 id="rewards-title" className="t-h2 whitespace-nowrap text-navy">
                Exciting Rewards Are Waiting!
              </h2>
            </div>
            <p className="mt-2 text-sm font-medium text-body">Spin the wheel and stand a chance to win:</p>
            <ul className="mt-4 grid grid-cols-5 items-stretch gap-3">
              {rewards.map(({ key, lines, color }) => (
                <li key={key} className="flex h-full flex-col items-center rounded-2xl bg-white px-2 pb-3 pt-3 text-center shadow-[0_8px_16px_-12px_rgba(76,56,180,0.4),0_0_0_1px_rgba(150,160,225,0.25)]">
                  <span className="grid h-[4.5rem] w-full place-items-center">
                    <RewardArt kind={key} size={key === "GIFT" ? 62 : 54} />
                  </span>
                  <span className="mt-2.5 text-[0.9375rem] font-extrabold leading-tight text-balance text-navy">{lines[0]}</span>
                  {lines[1] ? <span className="mt-1 text-[0.8125rem] font-semibold leading-tight text-body text-balance">{lines[1]}</span> : null}
                  <span aria-hidden="true" className="mt-auto pt-3"><span className="block h-1 w-7 rounded-full" style={{ background: color }} /></span>
                </li>
              ))}
            </ul>
          </aside>
        </section>

        {/* How to participate */}
        <section id="how-it-works" aria-labelledby="how-title" className="mt-[clamp(1rem,2.5svh,2rem)] scroll-mt-6 text-center">
          <h2 id="how-title" className="t-h2 flex items-center justify-center gap-5 text-navy">
            <span aria-hidden="true" className="h-0.5 w-16 rounded-full bg-gradient-to-r from-transparent to-brand-pink" />
            <span>How to <span className="grad-text font-black">Participate?</span></span>
            <span aria-hidden="true" className="h-0.5 w-16 rounded-full bg-gradient-to-l from-transparent to-brand-pink" />
          </h2>
          <p className="mt-1.5 text-base font-medium text-body">A simple 3-step journey to unlock your chance to win.</p>
          <ol className="mt-5 grid grid-cols-3 gap-x-[clamp(2rem,3.5vw,3.25rem)] text-left">
            {STEPS.map(({ title, text, art, ball }, i) => (
              <li key={title} className="relative flex items-center gap-[clamp(0.875rem,1.4vw,1.25rem)] rounded-[1.75rem] p-[clamp(1.25rem,2.2vw,2.25rem)] backdrop-blur-md shadow-[0_20px_40px_-24px_rgba(76,56,180,0.4),inset_0_1px_0_rgba(255,255,255,0.9),0_0_0_1px_rgba(255,255,255,0.7)] [background:radial-gradient(120%_140%_at_100%_100%,rgba(255,170,225,0.28),transparent_55%),radial-gradient(110%_130%_at_0%_0%,rgba(160,195,255,0.3),transparent_55%),rgba(255,255,255,0.62)]">
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2.5">
                    <span className="grid size-[3.25rem] place-items-center rounded-full text-[1.4rem] font-extrabold text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.25)]" style={{ background: `radial-gradient(circle at 32% 24%, ${ball[0]} 0%, ${ball[1]} 48%, ${ball[2]} 100%)`, boxShadow: `inset 0 -0.2667rem 0.5333rem rgba(0,0,0,0.18), inset 0 0.2rem 0.3333rem rgba(255,255,255,0.55), 0 0.6667rem 1.3333rem -0.4rem ${ball[1]}aa, 0 0 0 0.2667rem ${ball[1]}22` }}>{i + 1}</span>
                    <b className="text-[clamp(1.1875rem,1.45vw,1.5rem)] font-extrabold tracking-[-0.01em] text-navy">{title}</b>
                  </span>
                  <span className="mt-3 block text-[clamp(0.9375rem,1vw,1.0625rem)] font-medium leading-[1.55] text-body">{text}</span>
                </span>
                <Image src={art.src} alt="" width={art.w} height={art.h} className="h-[clamp(6.5rem,10vw,10.5rem)] w-auto shrink-0 drop-shadow-[0_12px_14px_rgba(76,56,180,0.2)]" />
                {i < STEPS.length - 1 ? (
                  <span aria-hidden="true" className="absolute -right-[clamp(1.5rem,2.6vw,2.4rem)] top-1/2 z-10 grid size-[clamp(2.25rem,3vw,2.75rem)] -translate-y-1/2 place-items-center rounded-full bg-white text-brand-purple shadow-[0_8px_18px_-8px_rgba(76,56,180,0.55),0_0_0_1px_rgba(150,160,225,0.3)]"><ArrowRight size={20} /></span>
                ) : null}
              </li>
            ))}
          </ol>
        </section>

        {/* Closing call to action */}
        <section aria-label="Join the campaign" className="relative mt-[clamp(1.25rem,3svh,2rem)] overflow-hidden rounded-[2rem] bg-gradient-to-r from-navy to-brand-purple px-[clamp(1.75rem,3.5vw,3.5rem)] py-7 text-white shadow-[0_24px_44px_-22px_rgba(59,43,168,0.8)]">
          <Image src="/brand/ref/pitex-skyline.webp" alt="" width={1400} height={180} className="pointer-events-none absolute bottom-0 left-0 h-[88%] w-auto max-w-[22%] object-cover object-left opacity-90 [mask-image:linear-gradient(90deg,#000_70%,transparent)]" />
          <div className="relative flex items-center justify-between gap-8">
            <h2 className="t-h2 ml-[clamp(0rem,15vw,17rem)] max-w-[18ch]">
              Ready to be a part of <span className="text-brand-pink">PITEX</span> with <span className="text-brand-blue">iZhinga</span>?
            </h2>
            <ul className="hidden items-center divide-x divide-white/25 xl:flex">
              {PROMISES.map(({ label, Icon }) => (
                <li key={label[0]} className="flex flex-col items-center px-[clamp(0.75rem,1.5vw,1.5rem)] text-center">
                  <Icon size={26} className="text-brand-pink" aria-hidden="true" />
                  <span className="mt-1.5 text-sm font-semibold leading-tight">
                    {label[0]}
                    <br />
                    {label[1]}
                  </span>
                </li>
              ))}
            </ul>
            {live ? (
              <Link href={registerHref} className="inline-flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-pink to-brand-pink px-8 text-[1.0625rem] font-bold text-white shadow-[0_0_0_3px_rgba(255,255,255,0.35),0_14px_26px_-12px_rgba(240,39,143,0.9)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                Register for PITEX <ArrowRight size={20} aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </section>

        <footer className="mt-5 flex items-center justify-center gap-6 text-sm font-semibold text-body">
          <Link href={termsHref} prefetch={false} className="hover:text-brand-purple">Campaign terms</Link>
          <Link href={privacyHref} prefetch={false} className="hover:text-brand-purple">Privacy policy</Link>
        </footer>
      </div>
    </div>
  );
}
