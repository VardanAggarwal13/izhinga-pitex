import { campaignBase } from "@/lib/client/paths";
import { BRAND } from "@/lib/brand";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, FileText, Gift, Info, ShieldCheck, Target, Zap, type LucideIcon } from "lucide-react";
import { connectDb } from "@/lib/db/connect";
import { AppError } from "@/lib/http";
import { getPublicCampaign } from "@/server/services/campaign";
import { Notice, Shell } from "@/components/customer/ui";
import { ResumeLink } from "@/components/customer/ResumeLink";
import { ScanBeacon } from "@/components/customer/ScanBeacon";
import { Star4, SuitcaseArt } from "@/components/customer/art";
import { DesktopLanding } from "@/components/customer/DesktopLanding";

// Static, refreshed at most once a minute: the campaign status and links change rarely, and a page served from the CDN
// opens far faster than one built on the server for every visitor. The QR source (?src=) is read in the browser.
export const revalidate = 60;

const PILLARS: { label: [string, string?]; Icon: LucideIcon }[] = [
  { label: ["Rewards"], Icon: Gift },
  { label: ["Quick", "Tasks"], Icon: Zap },
  { label: ["Spin &", "Win"], Icon: Target },
];

export default async function LandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await connectDb();
  const c = await getPublicCampaign(slug).catch((e) => {
    if (e instanceof AppError && e.status === 404) return null;
    throw e;
  });
  if (!c) notFound();

  const live = c.status === "live";
  const registerHref = `${campaignBase(c.slug)}/register`;

  return (
    <>
    {/* Phones and tablets */}
    <div className="lg:hidden">
    <Shell
      title={
        <>
          <span className="block text-[clamp(1.4rem,6.4vw,1.7rem)] lg:text-3xl font-extrabold tracking-[-0.02em]">Welcome to iZhinga at</span>
          <span className="grad-text block text-[clamp(2.7rem,14.5vw,3.5rem)] lg:text-[4.75rem] font-black leading-[1.02] tracking-[-0.04em]">PITEX!</span>
        </>
      }
      subtitle={
        <>
          From seamless bookings to real-time travel assistance and trusted local discoveries, experience a smarter, more confident way to travel.
          <span className="mt-1.5 block font-bold text-navy [@media(max-height:48.75em)]:hidden">One App. More Possibilities. Less Travel Stress.</span>
        </>
      }
      hero={
        <div className="relative mt-1">
          {/* Soft stage: a lit halo, two clouds and a few sparkles give the illustration depth. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-[-12%] bottom-[-2%] top-[4%]">
            <div className="absolute left-1/2 top-1/2 h-[96%] w-[96%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,.95)_0%,rgba(190,170,255,.30)_55%,rgba(255,196,232,.14)_78%,transparent_100%)]" />
            <div className="absolute bottom-[12%] left-[4%] h-9 w-28 rounded-full bg-white/85 blur-md" />
            <div className="absolute bottom-[7%] left-[16%] h-7 w-20 rounded-full bg-purple-tint blur-md" />
            <div className="absolute bottom-[14%] right-[2%] h-9 w-28 rounded-full bg-white/85 blur-md" />
            <div className="absolute bottom-[9%] right-[14%] h-7 w-16 rounded-full bg-pink-tint/80 blur-md" />
            <Star4 className="twinkle absolute left-[10%] top-[16%] size-5" color={BRAND.sky} />
            <Star4 className="twinkle absolute right-[9%] top-[10%] size-6 [animation-delay:.8s]" color={BRAND.pink} />
            <Star4 className="twinkle absolute right-[16%] top-[46%] size-4 [animation-delay:1.6s]" color={BRAND.purple} />
            <Star4 className="twinkle absolute left-[6%] top-[52%] size-4 [animation-delay:2.2s]" color={BRAND.blue} />
          </div>
          <div className="relative">
            <div className="bob">
              <SuitcaseArt />
            </div>
            <div aria-hidden="true" className="mx-auto -mt-3 h-3.5 w-[52%] rounded-[50%] bg-brand-purple/20 blur-md" />
          </div>
        </div>
      }
    >
      <ScanBeacon slug={c.slug} />

      <ul className="glass mx-auto grid max-w-[23.75rem] grid-cols-3 lg:mx-0 divide-x divide-line py-4" aria-label="What to expect">
        {PILLARS.map(({ label, Icon }) => (
          <li key={label.join("")} className="flex flex-col items-center gap-2 px-1 text-center">
            <span className="icon-tile">
              <Icon size={22} strokeWidth={2.1} aria-hidden="true" />
            </span>
            <span className="text-[0.8125rem] font-bold leading-[1.15] text-navy">
              {label[0]}
              {label[1] ? (
                <>
                  <br />
                  {label[1]}
                </>
              ) : null}
            </span>
          </li>
        ))}
      </ul>

      {live ? (
        <>
          <ResumeLink href={registerHref} className="btn-cta mx-auto mt-5 block w-full max-w-[23.75rem] lg:mx-0">
            Get Started <ArrowRight size={20} aria-hidden="true" />
          </ResumeLink>
          <p className="mt-3 text-center text-xs font-medium text-body lg:max-w-[23.75rem]">One spin per participant</p>
        </>
      ) : (
        <div className="mx-auto mt-5 max-w-[23.75rem] lg:mx-0">
          <Notice tone="warn">{c.status === "ended" ? "This campaign has ended. Thank you for visiting!" : "This campaign isn't open yet. Please check back soon."}</Notice>
        </div>
      )}

      <nav aria-label="More about the campaign" className="mx-auto mt-6 grid max-w-[23.75rem] grid-cols-2 gap-2.5 lg:mx-0">
        <Link href={`${campaignBase(c.slug)}/rewards`} className="chip-link w-full justify-center !gap-1.5 !px-2.5 !text-[0.7813rem] min-[22.5rem]:!gap-2 min-[22.5rem]:!px-4 min-[22.5rem]:!text-[0.8125rem]">
          <Gift size={16} className="shrink-0 text-brand-pink" aria-hidden="true" /> View rewards
        </Link>
        <Link href={`${campaignBase(c.slug)}/about`} className="chip-link w-full justify-center !gap-1.5 !px-2.5 !text-[0.7813rem] min-[22.5rem]:!gap-2 min-[22.5rem]:!px-4 min-[22.5rem]:!text-[0.8125rem]">
          <Info size={16} className="shrink-0 text-brand-blue" aria-hidden="true" /> About iZhinga
        </Link>
        {c.termsUrl && !c.termsUrl.startsWith("/") ? (
          <a className="chip-link w-full justify-center !gap-1.5 !px-2.5 !text-[0.7813rem] min-[22.5rem]:!gap-2 min-[22.5rem]:!px-4 min-[22.5rem]:!text-[0.8125rem]" href={c.termsUrl} target="_blank" rel="noopener noreferrer">
            <FileText size={16} className="shrink-0 text-brand-purple" aria-hidden="true" /> Campaign terms
          </a>
        ) : (
          <Link href="/terms" className="chip-link w-full justify-center !gap-1.5 !px-2.5 !text-[0.7813rem] min-[22.5rem]:!gap-2 min-[22.5rem]:!px-4 min-[22.5rem]:!text-[0.8125rem]">
            <FileText size={16} className="shrink-0 text-brand-purple" aria-hidden="true" /> Campaign terms
          </Link>
        )}
        {c.privacyUrl && !c.privacyUrl.startsWith("/") ? (
          <a className="chip-link w-full justify-center !gap-1.5 !px-2.5 !text-[0.7813rem] min-[22.5rem]:!gap-2 min-[22.5rem]:!px-4 min-[22.5rem]:!text-[0.8125rem]" href={c.privacyUrl} target="_blank" rel="noopener noreferrer">
            <ShieldCheck size={16} className="shrink-0 text-success" aria-hidden="true" /> Privacy policy
          </a>
        ) : (
          <Link href="/privacy" className="chip-link w-full justify-center !gap-1.5 !px-2.5 !text-[0.7813rem] min-[22.5rem]:!gap-2 min-[22.5rem]:!px-4 min-[22.5rem]:!text-[0.8125rem]">
            <ShieldCheck size={16} className="shrink-0 text-success" aria-hidden="true" /> Privacy policy
          </Link>
        )}
      </nav>
    </Shell>
    </div>
    {/* Laptops and desktops */}
    <DesktopLanding
      base={campaignBase(c.slug)}
      registerHref={registerHref}
      live={live}
      status={c.status}
      startAt={c.startAt}
      endAt={c.endAt}
      rewardKeys={c.rewards.map((r) => r.key)}
      termsHref={c.termsUrl || "/terms"}
      privacyHref={c.privacyUrl || "/privacy"}
    />
    </>
  );
}
