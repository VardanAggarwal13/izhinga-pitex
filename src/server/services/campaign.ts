import { legalHref } from "@/lib/legal-links";
import { AppError } from "@/lib/http";
import { Campaign, EventLog, RewardConfig } from "@/server/models";
import { REWARD_LABELS } from "./campaign-labels";

export const EVENT_TYPES = ["scan", "view", "register_start"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export { REWARD_LABELS };

export type PublicCampaign = {
  slug: string;
  title: string;
  status: string;
  startAt: string | null;
  endAt: string | null;
  timezone: string;
  eligibilityMode: string;
  termsVersion: string | null;
  termsUrl: string | null;
  privacyUrl: string | null;
  supportContact: string | null;
  links: Partial<Record<"instagram" | "facebook" | "app" | "rating", string>>;
  rewards: { key: string; label: string }[];
  prizeTerms: Record<string, string>;
};

type CacheEntry<T> = { at: number; value: T };
const PUBLIC_TTL_MS = 15_000;
const ID_TTL_MS = 60_000;
const publicCache = new Map<string, CacheEntry<PublicCampaign>>();
const idCache = new Map<string, CacheEntry<string>>();

/** Clear cached campaign metadata after admin edits so changes take effect immediately. */
export function invalidateCampaignCache(slug?: string): void {
  if (slug) {
    const key = slug.toLowerCase();
    publicCache.delete(key);
    idCache.delete(key);
    return;
  }
  publicCache.clear();
  idCache.clear();
}

/** Fast slug -> campaignId resolution for participant auth checks. */
export async function getCampaignIdBySlug(slug: string): Promise<string> {
  const key = String(slug).toLowerCase();
  const hit = idCache.get(key);
  if (hit && Date.now() - hit.at < ID_TTL_MS) return hit.value;
  const c = await Campaign.findOne({ slug: key }).select("_id").lean<{ _id: unknown } | null>();
  if (!c) throw new AppError("NOT_FOUND", "Campaign not found.", 404);
  const id = String(c._id);
  idCache.set(key, { at: Date.now(), value: id });
  return id;
}

/** Public, read-only campaign config. Never includes allocation data. */
export async function getPublicCampaign(slug: string): Promise<PublicCampaign> {
  const key = String(slug).toLowerCase();
  const hit = publicCache.get(key);
  if (hit && Date.now() - hit.at < PUBLIC_TTL_MS) return hit.value;

  const c = await Campaign.findOne({ slug: key })
    .select("slug title status startAt endAt timezone eligibilityMode configVersion termsVersion termsUrl privacyUrl supportContact links")
    .lean<{
      _id: unknown;
      slug: string;
      title: string;
      status: string;
      startAt?: Date;
      endAt?: Date;
      timezone: string;
      eligibilityMode: string;
      configVersion: number;
      termsVersion?: string;
      termsUrl?: string;
      privacyUrl?: string;
      supportContact?: string;
      links?: Partial<Record<"instagram" | "facebook" | "app" | "rating", string>>;
    } | null>();
  if (!c) throw new AppError("NOT_FOUND", "Campaign not found.", 404);
  idCache.set(key, { at: Date.now(), value: String(c._id) });

  const cfg = await RewardConfig.findOne({ campaignId: c._id, version: c.configVersion })
    .select("prizeTerms")
    .lean<{ prizeTerms?: Map<string, string> | Record<string, string> } | null>();

  const links: PublicCampaign["links"] = {};
  for (const k of ["instagram", "facebook", "app", "rating"] as const) {
    const v = c.links?.[k];
    if (typeof v === "string" && /^https:\/\//.test(v)) links[k] = v;
  }
  // The rating task opens the app's reviews on Google Play (where "Write a review" sits), not just its store page.
  if (links.rating && /^https:\/\/play\.google\.com\/store\/apps\/details\?/.test(links.rating) && !/showAllReviews=/.test(links.rating)) {
    links.rating += "&showAllReviews=true";
  }
  const prizeTerms: Record<string, string> = {};
  if (cfg?.prizeTerms) {
    const entries = cfg.prizeTerms instanceof Map ? cfg.prizeTerms.entries() : Object.entries(cfg.prizeTerms);
    for (const [k, v] of entries) prizeTerms[k] = v;
  }

  const dto: PublicCampaign = {
    slug: c.slug,
    title: c.title,
    status: c.status,
    startAt: c.startAt ? new Date(c.startAt).toISOString() : null,
    endAt: c.endAt ? new Date(c.endAt).toISOString() : null,
    timezone: c.timezone,
    eligibilityMode: c.eligibilityMode,
    termsVersion: c.termsVersion ?? null,
    termsUrl: legalHref(c.termsUrl, "terms"),
    privacyUrl: legalHref(c.privacyUrl, "privacy"),
    supportContact: c.supportContact ?? null,
    links,
    rewards: [...REWARD_LABELS],
    prizeTerms,
  };
  publicCache.set(key, { at: Date.now(), value: dto });
  return dto;
}

/** Raw analytics event. Distinct sessions are de-duplicated later, in metrics, not here. */
export async function recordEvent(input: {
  slug: string;
  anonymousSession: string;
  type: EventType;
  source: string;
  participantId?: string;
}): Promise<void> {
  if (!EVENT_TYPES.includes(input.type)) throw new AppError("INVALID_EVENT", "Unknown event.", 400);
  const c = await Campaign.findOne({ slug: String(input.slug).toLowerCase() }).select("sources");
  if (!c) throw new AppError("NOT_FOUND", "Campaign not found.", 404);
  const source = (c.sources as string[]).includes(input.source) ? input.source : "other";
  await EventLog.create({
    campaignId: c._id,
    anonymousSession: String(input.anonymousSession).slice(0, 64),
    participantId: input.participantId,
    type: input.type,
    source,
  });
}
