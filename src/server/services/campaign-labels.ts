/** Pure data (safe to import from client components). Order matters: it is the wheel segment order. */
export const REWARD_LABELS = [
  { key: "MILES", label: "100 iZhinga Miles" },
  { key: "RETRY", label: "Oops! Better luck next time" },
  { key: "GIFT", label: "Exclusive iZhinga Goodies" },
  { key: "COUPON", label: "300 iZ Coins worth of ₹300/-" },
  { key: "LUCKY", label: "Lucky Draw Entry" },
] as const;
