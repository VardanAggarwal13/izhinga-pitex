import { campaignHome } from "@/lib/client/paths";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connectDb } from "@/lib/db/connect";
import { AppError } from "@/lib/http";
import { getPublicCampaign } from "@/server/services/campaign";
import { RewardArt } from "@/components/customer/art";
import { Shell } from "@/components/customer/ui";

export const dynamic = "force-dynamic";

// Official reward wording (supplied by the iZhinga team).
const REWARDS: { key: "MILES" | "COUPON" | "GIFT" | "LUCKY" | "RETRY"; lines: [string, string?] }[] = [
  { key: "MILES", lines: ["100 iZhinga", "Miles"] },
  { key: "COUPON", lines: ["Flat", "₹300 OFF"] },
  { key: "GIFT", lines: ["Exclusive", "iZhinga Goodies"] },
  { key: "LUCKY", lines: ["Lucky", "Draw Entry"] },
  { key: "RETRY", lines: ["Try Again", "(Another chance!)"] },
];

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

  return (
    <Shell title="Rewards You Can Win" subtitle="Spin the wheel and stand a chance to win:">
      <ul className="grid grid-cols-2 gap-3">
        {REWARDS.filter((r) => available.has(r.key)).map(({ key, lines }) => (
          <li
            key={key}
            className={`glass flex items-center px-3 py-5 ${key === "RETRY" ? "col-span-2 flex-row justify-center gap-4 text-left" : "flex-col text-center"}`}
          >
            {/* Every icon sits on the same 72px stage so the five rewards carry equal visual weight. */}
            <span className="grid h-[4.5rem] w-[5.25rem] shrink-0 place-items-center">
              <RewardArt kind={key} size={key === "GIFT" ? 70 : 62} />
            </span>
            <span className={key === "RETRY" ? "" : "mt-2.5"}>
              <span className="block text-[0.9375rem] font-bold leading-tight text-[#14185A]">{lines[0]}</span>
              <span className={`block text-[0.9375rem] leading-tight ${lines[1]?.startsWith("(") ? "font-medium text-[#3A3F86]" : "font-bold text-[#14185A]"}`}>{lines[1]}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mx-auto mt-5 max-w-[34ch] text-center text-xs leading-relaxed text-[#4F559B]">
        Each participant receives one spin, with one reward assigned per participation. Rewards are subject to campaign allocation and availability.
      </p>
      <Link href={campaignHome(c.slug)} className="btn-outline mt-6">
        Back
      </Link>
    </Shell>
  );
}
