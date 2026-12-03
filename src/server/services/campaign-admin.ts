import { z } from "zod";
import { AppError } from "@/lib/http";
import { Campaign, RewardConfig, type CampaignStatus } from "@/server/models";
import { audit, type AuditActor } from "./audit";
import { invalidateCampaignCache } from "./campaign";
import { getReadiness } from "./readiness";

const httpsUrl = z.union([z.literal(""), z.string().url().max(500).refine((u) => u.startsWith("https://"), "Must be an https:// link")]);
const isoDate = z.string().refine((s) => !Number.isNaN(Date.parse(s)), "Invalid date");

export const campaignPatchSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    startAt: isoDate,
    endAt: isoDate,
    eligibilityMode: z.enum(["staff_checkin", "free_checkin"]),
    termsVersion: z.string().trim().max(40),
    termsUrl: httpsUrl,
    privacyUrl: httpsUrl,
    supportContact: z.string().trim().max(200),
    claimExpiryDays: z.number().int().min(1).max(90),
    sources: z.array(z.string().regex(/^[a-z0-9-]{1,32}$/)).max(30),
    links: z.object({ instagram: httpsUrl, facebook: httpsUrl, app: httpsUrl, rating: httpsUrl }).partial(),
  })
  .partial()
  .strict();

export type CampaignPatch = z.infer<typeof campaignPatchSchema>;

function invalid(err: z.ZodError): AppError {
  const first = err.issues[0];
  return new AppError("INVALID_INPUT", `${first.path.join(".") || "input"}: ${first.message}`, 400);
}

export async function createCampaign(input: { slug: string; title: string }, actor: AuditActor): Promise<{ id: string }> {
  const parsed = z.object({ slug: z.string().regex(/^[a-z0-9-]{2,40}$/), title: z.string().trim().min(1).max(120) }).safeParse(input);
  if (!parsed.success) throw invalid(parsed.error);
  if (await Campaign.exists({ slug: parsed.data.slug })) throw new AppError("SLUG_TAKEN", "That campaign URL is already used.", 409);
  const c = await Campaign.create({ ...parsed.data, status: "draft" });
  await RewardConfig.create({ campaignId: c._id, version: 1, weights: { MILES: 15, RETRY: 15, GIFT: 25, COUPON: 25, LUCKY: 20 } });
  await audit({ actor, action: "campaign.create", entity: "campaign", entityId: String(c._id), diff: { slug: parsed.data.slug } });
  return { id: String(c._id) };
}

export async function updateCampaign(id: string, patch: unknown, actor: AuditActor): Promise<void> {
  const parsed = campaignPatchSchema.safeParse(patch);
  if (!parsed.success) throw invalid(parsed.error);
  const c = await Campaign.findById(id);
  if (!c) throw new AppError("NOT_FOUND", "Campaign not found.", 404);

  const p = parsed.data;
  const start = p.startAt ?? (c.startAt ? c.startAt.toISOString() : undefined);
  const end = p.endAt ?? (c.endAt ? c.endAt.toISOString() : undefined);
  if (start && end && Date.parse(end) <= Date.parse(start)) {
    throw new AppError("INVALID_INPUT", "endAt: must be after the start date", 400);
  }

  const $set: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) {
    if (k === "links") for (const [lk, lv] of Object.entries(v as Record<string, string>)) $set[`links.${lk}`] = lv;
    else if (k === "startAt" || k === "endAt") $set[k] = new Date(v as string);
    else $set[k] = v;
  }
  await Campaign.updateOne({ _id: id }, { $set });
  invalidateCampaignCache(c.slug);
  await audit({ actor, action: "campaign.update", entity: "campaign", entityId: id, diff: p });
}

const TRANSITIONS: Record<CampaignStatus, CampaignStatus[]> = {
  draft: ["live"],
  live: ["paused", "ended"],
  paused: ["live", "ended"],
  ended: [],
};

/** Status changes. Going live (or resuming) requires every required setting to be filled in. */
export async function setCampaignStatus(id: string, status: CampaignStatus, actor: AuditActor): Promise<void> {
  const c = await Campaign.findById(id);
  if (!c) throw new AppError("NOT_FOUND", "Campaign not found.", 404);
  if (!TRANSITIONS[c.status as CampaignStatus]?.includes(status)) {
    throw new AppError("INVALID_TRANSITION", `A ${c.status} campaign cannot become ${status}.`, 409);
  }
  if (status === "live") {
    const r = await getReadiness(id);
    if (!r.ready) throw new AppError("NOT_READY", `Cannot go live yet. Missing: ${r.missing.join(", ")}.`, 409);
  }
  await Campaign.updateOne({ _id: id }, { $set: { status }, $unset: status === "live" ? { pauseReason: "" } : {} });
  invalidateCampaignCache(c.slug);
  await audit({ actor, action: "campaign.status", entity: "campaign", entityId: id, diff: { from: c.status, to: status } });
}
