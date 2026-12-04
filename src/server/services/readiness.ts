import { Campaign, RewardConfig } from "@/server/models";

export type ReadinessItem = { key: string; label: string; ok: boolean; required: boolean };

/**
 * Go-live gate (Spec §2): a campaign cannot go live until every required item is filled in.
 * Optional items are shown on the dashboard but do not block launch.
 */
export async function getReadiness(campaignId: string): Promise<{ ready: boolean; items: ReadinessItem[]; missing: string[] }> {
  const c = await Campaign.findById(campaignId)
      .select("title startAt endAt termsVersion termsUrl privacyUrl supportContact configVersion links")
      .lean<{
        title?: string;
        startAt?: Date;
        endAt?: Date;
        termsVersion?: string;
        termsUrl?: string;
        privacyUrl?: string;
        supportContact?: string;
        configVersion: number;
        links?: Partial<Record<"instagram" | "app", string>>;
      } | null>();
  if (!c) return { ready: false, items: [], missing: ["Campaign not found"] };
  const cfg = await RewardConfig.findOne({ campaignId, version: c.configVersion }).select("_id").lean();

  const items: ReadinessItem[] = [
    { key: "title", label: "Campaign title", ok: Boolean(c.title?.trim()), required: true },
    { key: "dates", label: "Start and end dates", ok: Boolean(c.startAt && c.endAt && c.endAt > c.startAt), required: true },
    { key: "terms", label: "Terms version and URL", ok: Boolean(c.termsVersion && c.termsUrl), required: true },
    { key: "privacy", label: "Privacy notice URL", ok: Boolean(c.privacyUrl), required: true },
    { key: "support", label: "Support contact", ok: Boolean(c.supportContact), required: true },
    { key: "config", label: "Reward rules configured", ok: Boolean(cfg), required: true },
    { key: "links", label: "Instagram and app links", ok: Boolean(c.links?.instagram && c.links?.app), required: false },
    { key: "coupon-integration", label: "Coupon integration connected", ok: false, required: false },
    { key: "miles-integration", label: "iZ Coins (₹100) integration connected", ok: false, required: false },
  ];
  const missing = items.filter((i) => i.required && !i.ok).map((i) => i.label);
  return { ready: missing.length === 0, items, missing };
}
