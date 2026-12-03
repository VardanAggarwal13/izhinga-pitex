import { campaignHome } from "@/lib/client/paths";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connectDb } from "@/lib/db/connect";
import { AppError } from "@/lib/http";
import { getPublicCampaign } from "@/server/services/campaign";
import { RewardArt } from "@/components/customer/art";
import { Shell } from "@/components/customer/ui";
import { REWARD_COPY as REWARDS } from "@/components/customer/rewardCopy";

export const revalidate = 60;

/** Rewards You Can Win: its own page, opened from the landing screen. */
export default async function RewardsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await connectDb();
  const c = await getPublicCampaign(slug).catch((e) => {
    if (e instanceof AppError && e.status === 404) return null;
    throw e;
  });
  if (!c) notFound();
  const available = new Set(c.rewards.map((r) => r.key));
  const shown = REWARDS.filter((r) => available.has(r.key));

  return (
    <Shell wide active="rewards" title="Exciting Rewards Are Waiting!" subtitle="Spin the wheel and stand a chance to win:">
      {/* Laptops and desktops: one glass panel with the five rewards side by side */}
      <div className="mx-auto hidden max-w-[72rem] rounded-[1.75rem] p-8 backdrop-blur-md shadow-[0_20px_44px_-24px_rgba(76,56,180,0.4),inset_0_1px_0_rgba(255,255,255,0.9),0_0_0_1px_rgba(255,255,255,0.7)] [background:radial-gradient(100%_120%_at_100%_0%,rgba(255,175,225,0.3),transparent_60%),radial-gradient(100%_120%_at_0%_100%,rgba(170,190,255,0.3),transparent_60%),rgba(255,255,255,0.66)] lg:block">
        <ul className="grid grid-cols-5 gap-5">
          {shown.map(({ key, lines, color, tint }) => (
            <li key={key} className="flex flex-col items-center rounded-3xl bg-white px-3 pb-6 pt-5 text-center shadow-[0_14px_26px_-18px_rgba(76,56,180,0.45),0_0_0_1px_rgba(150,160,225,0.22)]">
              <span className="grid h-[7.5rem] w-full place-items-center rounded-2xl" style={{ background: tint }}>
                <RewardArt kind={key} size={key === "GIFT" ? 84 : 74} />
              </span>
              <span className="mt-4 text-[1.0625rem] font-extrabold leading-tight text-navy">{lines[0]}</span>
              {lines[1] ? <span className={`mt-1 text-balance text-[0.9375rem] leading-tight ${lines[0] === "Oops!" ? "font-medium text-body" : "font-extrabold text-navy"}`}>{lines[1]}</span> : null}
              <span aria-hidden="true" className="mt-3 h-1 w-9 rounded-full" style={{ background: color }} />
            </li>
          ))}
        </ul>
      </div>
      {/* Phones and tablets: tall cards, two across, with the picture on a tinted top */}
      <ul className="mx-auto grid max-w-[27.5rem] grid-cols-2 gap-3.5 sm:max-w-[36rem] sm:grid-cols-3 lg:hidden">
        {shown.map(({ key, lines, color, tint }, i) => {
          const last = i === shown.length - 1 && shown.length % 2 === 1;
          return (
            <li
              key={key}
              className={`overflow-hidden rounded-3xl bg-white shadow-[0_18px_30px_-20px_rgba(76,56,180,0.55),0_0_0_1px_rgba(150,160,225,0.28)] ${last ? "col-span-2 sm:col-span-1" : ""}`}
            >
              <span
                aria-hidden="true"
                className={`grid place-items-center ${last ? "h-[5.5rem] sm:h-[6.75rem]" : "h-[6.75rem]"}`}
                style={{ background: `radial-gradient(90% 90% at 50% 20%, #fff 0%, ${tint} 100%)` }}
              >
                <RewardArt kind={key} size={key === "GIFT" ? 66 : 60} />
              </span>
              <span className="flex min-h-[5rem] flex-col items-center justify-center px-3 pb-4 pt-3 text-center">
                <span className="text-[0.9688rem] font-extrabold leading-tight tracking-[-0.01em] text-navy">{lines[0]}</span>
                {lines[1] ? (
                  <span className={`mt-0.5 text-balance text-[0.875rem] leading-tight ${lines[0] === "Oops!" ? "font-medium text-body" : "font-bold text-navy"}`}>{lines[1]}</span>
                ) : null}
                <span aria-hidden="true" className="mt-2.5 h-1 w-8 rounded-full" style={{ background: color }} />
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mx-auto mt-5 max-w-[36ch] text-center text-xs leading-relaxed text-body">
        Each participant receives one spin, with one reward assigned per participation.
      </p>
      <Link href={campaignHome(c.slug)} className="btn-outline !flex mx-auto mt-4 max-w-[27.5rem]">
        Back
      </Link>
    </Shell>
  );
}
