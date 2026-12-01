import type { Integrations } from "./types";

/** In-memory sandbox for staging: never touches a real balance or coupon service. */
export function sandboxProviders(): Integrations {
  const miles = new Map<string, string>();
  const coupons = new Map<string, string>();
  return {
    miles: {
      async credit({ idempotencyKey }) {
        if (!miles.has(idempotencyKey)) miles.set(idempotencyKey, `sandbox-miles-${miles.size + 1}`);
        return { externalId: miles.get(idempotencyKey)! };
      },
    },
    coupon: {
      async issue({ idempotencyKey }) {
        if (!coupons.has(idempotencyKey)) coupons.set(idempotencyKey, `sandbox-coupon-${coupons.size + 1}`);
        return { externalId: coupons.get(idempotencyKey)! };
      },
    },
  };
}
