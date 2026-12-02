import { BRAND } from "@/lib/brand";
/**
 * Reward wording and colours shared by the rewards page and the desktop landing page. Each reward takes the colour of
 * its slice on the wheel, so a visitor can match the card to the wheel.
 */
export type RewardKey = "MILES" | "COUPON" | "GIFT" | "LUCKY" | "RETRY";

export const REWARD_COPY: { key: RewardKey; lines: [string, string?]; color: string; tint: string }[] = [
  { key: "MILES", lines: ["100 iZhinga", "Miles"], color: BRAND.blue, tint: BRAND.blueTint },
  { key: "COUPON", lines: ["300 iZ Coins", "worth of ₹300/-"], color: BRAND.purple, tint: BRAND.purpleTint },
  { key: "GIFT", lines: ["Exclusive", "iZhinga Goodies"], color: BRAND.pink, tint: BRAND.pinkTint },
  { key: "LUCKY", lines: ["Lucky", "Draw Entry"], color: BRAND.aqua, tint: BRAND.blueTint },
  { key: "RETRY", lines: ["Oops!", "Better luck next time"], color: BRAND.navy, tint: BRAND.line },
];
