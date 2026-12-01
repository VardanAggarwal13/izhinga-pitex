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

/** Public, read-only campaign config. Never includes allocation data. */
export async function getPublicCampaign(slug: string): Promise<PublicCampaign> {
  const c = await Campaign.findOne({ slug: String(slug).toLowerCase() });
  if (!c) throw new AppError("NOT_FOUND", "Campaign not found.", 404);
  const cfg = await RewardConfig.findOne({ campaignId: c._id, version: c.configVersion });

  const links: PublicCampaign["links"] = {};
  for (const k of ["instagram", "facebook", "app", "rating"] as const) {
    const v = c.links?.[k];
    if (typeof v === "string" && /^https:\/\//.test(v)) links[k] = v;
  }
  const prizeTerms: Record<string, string> = {};
  if (cfg?.prizeTerms) for (const [k, v] of cfg.prizeTerms as Map<string, string>) prizeTerms[k] = v;

  return {
    slug: c.slug,
    title: c.title,
    status: c.status,
    startAt: c.startAt ? c.startAt.toISOString() : null,
    endAt: c.endAt ? c.endAt.toISOString() : null,
    timezone: c.timezone,
    eligibilityMode: c.eligibilityMode,
    termsVersion: c.termsVersion ?? null,
    termsUrl: c.termsUrl ?? null,
    privacyUrl: c.privacyUrl ?? null,
    supportContact: c.supportContact ?? null,
    links,
    rewards: [...REWARD_LABELS],
    prizeTerms,
  };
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
