import { campaignBase } from "@/lib/client/paths";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, FileText, Gift, Info, Target, Zap, type LucideIcon } from "lucide-react";
import { connectDb } from "@/lib/db/connect";
import { AppError } from "@/lib/http";
import { getPublicCampaign } from "@/server/services/campaign";
import { GradientLink, Notice, Shell } from "@/components/customer/ui";
import { ScanBeacon } from "@/components/customer/ScanBeacon";
import { Star4, SuitcaseArt } from "@/components/customer/art";

export const dynamic = "force-dynamic";

const PILLARS: { label: [string, string?]; Icon: LucideIcon }[] = [
  { label: ["Rewards"], Icon: Gift },
  { label: ["Quick", "Tasks"], Icon: Zap },
  { label: ["Spin &", "Win"], Icon: Target },
];

export default async function LandingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ src?: string }>;
}) {
  const { slug } = await params;
  const { src } = await searchParams;
  await connectDb();
  const c = await getPublicCampaign(slug).catch((e) => {
    if (e instanceof AppError && e.status === 404) return null;
    throw e;
  });
  if (!c) notFound();

  const live = c.status === "live";
  const registerHref = `${campaignBase(c.slug)}/register${src ? `?src=${encodeURIComponent(src)}` : ""}`;

  return (
    <>
      {/* The register screen needs Google's sign-in script: begin downloading it while the visitor reads this page. */}
      <link rel="preconnect" href="https://accounts.google.com" />
      <link rel="preload" as="script" href="https://accounts.google.com/gsi/client" />
    <Shell
      title={
        <>
          <span className="block text-[clamp(1.4rem,6.4vw,1.7rem)] lg:text-3xl font-extrabold tracking-[-0.02em]">Join iZhinga at</span>
          <span className="grad-text block text-[clamp(2.7rem,14.5vw,3.5rem)] lg:text-[4.75rem] font-black leading-[1.02] tracking-[-0.04em]">PITEX!</span>
        </>
      }
      subtitle="Complete a few quick activities and get a chance to Spin & Win exciting rewards!"
      hero={
        <div className="relative mt-1">
          {/* Soft stage: a lit halo, two clouds and a few sparkles give the illustration depth. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-[-12%] bottom-[-2%] top-[4%]">
            <div className="absolute left-1/2 top-1/2 h-[96%] w-[96%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,.95)_0%,rgba(190,170,255,.30)_55%,rgba(255,196,232,.14)_78%,transparent_100%)]" />
            <div className="absolute bottom-[12%] left-[4%] h-9 w-28 rounded-full bg-white/85 blur-md" />
            <div className="absolute bottom-[7%] left-[16%] h-7 w-20 rounded-full bg-[#E9E4FF]/80 blur-md" />
            <div className="absolute bottom-[14%] right-[2%] h-9 w-28 rounded-full bg-white/85 blur-md" />
            <div className="absolute bottom-[9%] right-[14%] h-7 w-16 rounded-full bg-[#FFE3F3]/80 blur-md" />
            <Star4 className="twinkle absolute left-[10%] top-[16%] size-5" color="#FFC13D" />
            <Star4 className="twinkle absolute right-[9%] top-[10%] size-6 [animation-delay:.8s]" color="#FD29BA" />
            <Star4 className="twinkle absolute right-[16%] top-[46%] size-4 [animation-delay:1.6s]" color="#7B4DFF" />
            <Star4 className="twinkle absolute left-[6%] top-[52%] size-4 [animation-delay:2.2s]" color="#1E7BFF" />
          </div>
          <div className="relative">
            <div className="bob">
              <SuitcaseArt />
            </div>
            <div aria-hidden="true" className="mx-auto -mt-3 h-3.5 w-[52%] rounded-[50%] bg-[#4A3FC4]/20 blur-md" />
          </div>
        </div>
      }
    >
      <ScanBeacon slug={c.slug} source={src ?? "other"} />

      <ul className="glass mx-auto grid max-w-[23.75rem] grid-cols-3 lg:mx-0 divide-x divide-[#C9CDF0]/60 py-4" aria-label="What to expect">
        {PILLARS.map(({ label, Icon }) => (
          <li key={label.join("")} className="flex flex-col items-center gap-2 px-1 text-center">
            <span className="icon-tile">
              <Icon size={22} strokeWidth={2.1} aria-hidden="true" />
            </span>
            <span className="text-[0.8125rem] font-bold leading-[1.15] text-[#14185A]">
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
          <GradientLink href={registerHref} className="mx-auto max-w-[23.75rem] lg:mx-0">
            Get Started <ArrowRight size={20} aria-hidden="true" />
          </GradientLink>
          <p className="mt-3 text-center text-xs font-medium text-[#4F559B] lg:max-w-[23.75rem]">One spin per participant</p>
        </>
      ) : (
        <div className="mx-auto mt-5 max-w-[23.75rem] lg:mx-0">
          <Notice tone="warn">{c.status === "ended" ? "This campaign has ended. Thank you for visiting!" : "This campaign isn't open yet. Please check back soon."}</Notice>
        </div>
      )}

      <nav aria-label="More about the campaign" className="mx-auto mt-6 grid max-w-[23.75rem] grid-cols-2 gap-2.5 lg:mx-0">
        <Link href={`${campaignBase(c.slug)}/rewards`} prefetch={false} className="chip-link w-full justify-center !gap-1.5 !px-2.5 !text-[0.7813rem] min-[22.5rem]:!gap-2 min-[22.5rem]:!px-4 min-[22.5rem]:!text-[0.8125rem]">
          <Gift size={16} className="shrink-0 text-[#E5156F]" aria-hidden="true" /> View rewards
        </Link>
        <Link href={`${campaignBase(c.slug)}/about`} prefetch={false} className="chip-link w-full justify-center !gap-1.5 !px-2.5 !text-[0.7813rem] min-[22.5rem]:!gap-2 min-[22.5rem]:!px-4 min-[22.5rem]:!text-[0.8125rem]">
          <Info size={16} className="shrink-0 text-[#1E7BFF]" aria-hidden="true" /> About iZhinga
        </Link>
        {c.termsUrl ? (
          <a className="chip-link col-span-2 w-full justify-center" href={c.termsUrl} target="_blank" rel="noopener noreferrer">
            <FileText size={16} className="shrink-0 text-[#7B4DFF]" aria-hidden="true" /> Campaign terms
          </a>
        ) : null}
      </nav>
    </Shell>
    </>
  );
}
