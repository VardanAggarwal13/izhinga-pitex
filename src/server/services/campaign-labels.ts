/** Pure data (safe to import from client components). Order matters: it is the wheel segment order. */
export const REWARD_LABELS = [
  { key: "MILES", label: "100 iZhinga Miles" },
  { key: "RETRY", label: "Try Again" },
  { key: "GIFT", label: "Exclusive iZhinga Goodies" },
  { key: "COUPON", label: "Flat ₹300 OFF" },
  { key: "LUCKY", label: "Lucky Draw Entry" },
] as const;
