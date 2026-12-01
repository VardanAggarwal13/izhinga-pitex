/**
 * Contracts for the two downstream systems. Both calls MUST be idempotent on `idempotencyKey`:
 * repeating a call with the same key never credits or issues twice and returns the same externalId.
 * The real iZhinga API contract is still pending; only the sandbox implementation exists.
 */
export interface MilesProvider {
  credit(input: { claimId: string; idempotencyKey: string }): Promise<{ externalId: string }>;
}

export interface CouponProvider {
  issue(input: { claimId: string; idempotencyKey: string; amountPaise: number }): Promise<{ externalId: string }>;
}

export type Integrations = { miles: MilesProvider; coupon: CouponProvider };
