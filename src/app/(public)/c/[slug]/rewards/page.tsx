import { campaignHome } from "@/lib/client/paths";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connectDb } from "@/lib/db/connect";
import { AppError } from "@/lib/http";
import { getPublicCampaign } from "@/server/services/campaign";
import { RewardArt } from "@/components/customer/art";
import { Shell } from "@/components/customer/ui";
import { REWARD_COPY as REWARDS } from "@/components/customer/rewardCopy";

export const dynamic = "force-dynamic";

/*
 * A ticket stub: coloured left end with the picture, a perforated tear line, and a notch cut out at the top and bottom
 * of that line. The notches are made with a mask, so they show whatever is behind the page. The mask would also cut off
 * a shadow, so the shadow sits on the wrapper instead. 5.75rem is the stub width and must match the stub below.
 */
const NOTCH =
  "[mask-image:radial-gradient(circle_0.5rem_at_5.75rem_0,transparent_97%,#000),radial-gradient(circle_0.5rem_at_5.75rem_100%,transparent_97%,#000)] [mask-composite:intersect] [-webkit-mask-composite:source-in]";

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
      <ul className="mx-auto grid max-w-[27.5rem] gap-3 sm:max-w-none sm:grid-cols-2 lg:hidden">
        {shown.map(({ key, lines, color, tint }, i) => (
          <li
            key={key}
            className={`drop-shadow-[0_10px_14px_rgba(76,56,180,0.13)] ${i === shown.length - 1 && shown.length % 2 === 1 ? "sm:col-span-2 sm:mx-auto sm:w-[calc(50%-0.375rem)] lg:w-[calc(50%-0.5rem)]" : ""}`}
          >
            <div className={`flex min-h-[4.75rem] items-stretch rounded-2xl bg-white/95 ${NOTCH}`}>
              <span aria-hidden="true" className="grid w-[5.75rem] shrink-0 place-items-center rounded-l-2xl" style={{ background: tint }}>
                <RewardArt kind={key} size={key === "GIFT" ? 52 : 46} />
              </span>
              <span aria-hidden="true" className="my-2.5 w-0 border-l-2 border-dashed" style={{ borderColor: `${color}66` }} />
              <span className="flex flex-1 flex-col justify-center gap-0.5 px-4 py-3">
                <span className="text-[1rem] font-extrabold leading-tight tracking-[-0.01em] text-navy">{lines[0]}</span>
                {lines[1] ? (
                  <span className={`text-[0.9375rem] leading-tight ${lines[0] === "Oops!" ? "font-medium text-body" : "font-extrabold text-navy"}`}>{lines[1]}</span>
                ) : null}
                <span aria-hidden="true" className="mt-1 h-1 w-8 rounded-full" style={{ background: color }} />
              </span>
            </div>
          </li>
        ))}
      </ul>
      <p className="mx-auto mt-5 max-w-[36ch] text-center text-xs leading-relaxed text-body">
        Each participant receives one spin, with one reward assigned per participation. Rewards are subject to campaign allocation and availability.
      </p>
      <Link href={campaignHome(c.slug)} className="btn-outline !flex mx-auto mt-4 max-w-[27.5rem]">
        Back
      </Link>
    </Shell>
  );
}
