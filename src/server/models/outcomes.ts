export const OUTCOMES = ["MILES", "RETRY", "GIFT", "COUPON", "LUCKY"] as const;
export type Outcome = (typeof OUTCOMES)[number];
export const CAMPAIGN_STATUSES = ["draft", "live", "paused", "ended"] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];
