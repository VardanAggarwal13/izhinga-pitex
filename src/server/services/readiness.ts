import { Campaign, Inventory, RewardConfig } from "@/server/models";

export type ReadinessItem = { key: string; label: string; ok: boolean; required: boolean };

/**
 * Go-live gate (Spec §2): a campaign cannot go live until every required item is filled in.
 * Optional items are shown on the dashboard but do not block launch.
 */
export async function getReadiness(campaignId: string): Promise<{ ready: boolean; items: ReadinessItem[]; missing: string[] }> {
  const [c, stock] = await Promise.all([
    Campaign.findById(campaignId)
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
        links?: Partial<Record<"instagram" | "facebook" | "app" | "rating", string>>;
      } | null>(),
    Inventory.find({ campaignId }).select("outcome available").lean<{ outcome: string; available: number }[]>(),
  ]);
  if (!c) return { ready: false, items: [], missing: ["Campaign not found"] };
  const cfg = await RewardConfig.findOne({ campaignId, version: c.configVersion })
    .select("prizeTerms")
    .lean<{ prizeTerms?: Map<string, string> | Record<string, string> } | null>();
  const terms = cfg?.prizeTerms
    ? cfg.prizeTerms instanceof Map
      ? cfg.prizeTerms
      : new Map(Object.entries(cfg.prizeTerms))
    : new Map<string, string>();
  const hasStock = (outcome: string) => stock.some((s) => s.outcome === outcome && s.available > 0);

  const items: ReadinessItem[] = [
    { key: "title", label: "Campaign title", ok: Boolean(c.title?.trim()), required: true },
    { key: "dates", label: "Start and end dates", ok: Boolean(c.startAt && c.endAt && c.endAt > c.startAt), required: true },
    { key: "terms", label: "Terms version and URL", ok: Boolean(c.termsVersion && c.termsUrl), required: true },
    { key: "privacy", label: "Privacy notice URL", ok: Boolean(c.privacyUrl), required: true },
    { key: "support", label: "Support contact", ok: Boolean(c.supportContact), required: true },
    { key: "config", label: "Reward rules configured", ok: Boolean(cfg), required: true },
    { key: "terms-gift", label: "Gift prize terms", ok: Boolean(terms.get("GIFT")), required: true },
    { key: "terms-coupon", label: "300 iZ Coins terms", ok: Boolean(terms.get("COUPON")), required: true },
    { key: "terms-lucky", label: "Lucky iZhinger prize terms", ok: Boolean(terms.get("LUCKY")), required: true },
    { key: "stock-gift", label: "Gift stock available", ok: hasStock("GIFT"), required: true },
    { key: "stock-lucky", label: "Lucky iZhinger stock available", ok: hasStock("LUCKY"), required: true },
    { key: "links", label: "Official social, app and rating links", ok: Boolean(c.links?.instagram && c.links?.facebook && c.links?.app && c.links?.rating), required: false },
    { key: "coupon-integration", label: "Coupon integration connected", ok: false, required: false },
    { key: "miles-integration", label: "iZ Coins (₹100) integration connected", ok: false, required: false },
  ];
  const missing = items.filter((i) => i.required && !i.ok).map((i) => i.label);
  return { ready: missing.length === 0, items, missing };
}
