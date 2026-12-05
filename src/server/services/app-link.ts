import mongoose from "mongoose";
import { AppClick, Campaign } from "@/server/models";

export const APP_STORE_FALLBACK = "https://play.google.com/store/apps/details?id=com.izhinga.travel&hl=en_IN";
export const LINK_PATH = "/go/app";

/** Link previews and crawlers (WhatsApp, Facebook, Google, ...) fetch a link without a person tapping it: they are not counted. */
const BOT = /bot|crawl|spider|preview|whatsapp|facebookexternalhit|slurp|telegram|discord|slack|linkedin|embedly|pinterest|skype|headless|lighthouse|curl|wget|python|axios|node-fetch/i;

export function isBot(userAgent: string | null): boolean {
  return !userAgent || BOT.test(userAgent);
}

export function deviceOf(userAgent: string | null): "android" | "ios" | "desktop" {
  const ua = userAgent ?? "";
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  return "desktop";
}

/** A short label made of letters, digits, "-" and "_"; anything else counts as "direct". */
export function cleanSource(raw: string | null): string {
  const s = String(raw ?? "").trim().toLowerCase();
  return /^[a-z0-9_-]{1,32}$/.test(s) ? s : "direct";
}

/** Where the link sends people: the app link saved in the campaign settings, or the Play Store page of the iZhinga app. */
export async function appStoreUrl(campaign: { links?: { app?: string } } | null): Promise<string> {
  const v = campaign?.links?.app;
  return typeof v === "string" && /^https:\/\//.test(v) ? v : APP_STORE_FALLBACK;
}

export async function findCampaignBySlug(slug: string) {
  return Campaign.findOne({ slug: slug.toLowerCase() }).select("_id links").lean<{ _id: unknown; links?: { app?: string } } | null>();
}

export async function recordAppClick(input: { campaignId: unknown; source: string; visitor: string; device: "android" | "ios" | "desktop" }) {
  await AppClick.create(input);
}

const TZ = "Asia/Kolkata";

export type AppLinkStats = {
  total: number;
  unique: number;
  today: number;
  last7: number;
  bySource: { source: string; clicks: number; unique: number; last: string }[];
  byDay: { day: string; clicks: number }[];
  byDevice: { device: string; clicks: number }[];
  recent: { at: string; source: string; device: string }[];
};

export async function getAppLinkStats(campaignId: string): Promise<AppLinkStats> {
  const match = { campaignId: new mongoose.Types.ObjectId(campaignId) };
  const now = new Date();
  const startOfToday = new Date(now.toLocaleDateString("en-CA", { timeZone: TZ }) + "T00:00:00+05:30");
  const weekAgo = new Date(startOfToday.getTime() - 6 * 86_400_000);
  const [total, uniqueIds, today, last7, bySource, byDay, byDevice, recent] = await Promise.all([
    AppClick.countDocuments(match),
    AppClick.distinct("visitor", match),
    AppClick.countDocuments({ ...match, createdAt: { $gte: startOfToday } }),
    AppClick.countDocuments({ ...match, createdAt: { $gte: weekAgo } }),
    AppClick.aggregate<{ _id: string; clicks: number; visitors: string[]; last: Date }>([
      { $match: match },
      { $group: { _id: "$source", clicks: { $sum: 1 }, visitors: { $addToSet: "$visitor" }, last: { $max: "$createdAt" } } },
      { $sort: { clicks: -1 } },
      { $limit: 100 },
    ]),
    AppClick.aggregate<{ _id: string; clicks: number }>([
      { $match: { ...match, createdAt: { $gte: weekAgo } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: TZ } }, clicks: { $sum: 1 } } },
    ]),
    AppClick.aggregate<{ _id: string; clicks: number }>([{ $match: match }, { $group: { _id: "$device", clicks: { $sum: 1 } } }, { $sort: { clicks: -1 } }]),
    AppClick.find(match).sort({ createdAt: -1 }).limit(15).select("source device createdAt").lean<{ source: string; device: string; createdAt: Date }[]>(),
  ]);
  const dayMap = new Map(byDay.map((d) => [d._id, d.clicks]));
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(weekAgo.getTime() + i * 86_400_000).toLocaleDateString("en-CA", { timeZone: TZ });
    return { day, clicks: dayMap.get(day) ?? 0 };
  });
  return {
    total,
    unique: uniqueIds.length,
    today,
    last7,
    bySource: bySource.map((s) => ({ source: s._id, clicks: s.clicks, unique: s.visitors.length, last: s.last.toISOString() })),
    byDay: days,
    byDevice: byDevice.map((d) => ({ device: d._id, clicks: d.clicks })),
    recent: recent.map((r) => ({ at: r.createdAt.toISOString(), source: r.source, device: r.device })),
  };
}
