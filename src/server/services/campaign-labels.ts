/** Pure data (safe to import from client components). Order matters: it is the wheel segment order. */
export const REWARD_LABELS = [
  { key: "MILES", label: "100 iZ Coins worth of ₹100/-" },
  { key: "RETRY", label: "Oops! Better luck next time" },
  { key: "GIFT", label: "Gift From iZhinga" },
  { key: "COUPON", label: "300 iZ Coins worth of ₹300/-" },
  { key: "LUCKY", label: "Lucky Draw" },
] as const;
