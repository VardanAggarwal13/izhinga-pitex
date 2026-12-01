import { randomInt } from "node:crypto";
import type { Outcome } from "@/server/models/outcomes";

export const BATCH_SIZE = 20;

/** Spec §5: one batch of 20 first-spin outcomes. */
export const BATCH_COMPOSITION: Record<Outcome, number> = {
  MILES: 4,
  RETRY: 3,
  GIFT: 6,
  COUPON: 6,
  LUCKY: 1,
};

/**
 * Build one shuffled batch (Fisher-Yates, crypto.randomInt by default).
 * `rand(maxExclusive)` must return an integer in [0, maxExclusive).
 * Server-side only; the result must never be sent to a client.
 */
export function generateBatch(
  rand: (maxExclusive: number) => number = (max) => randomInt(max),
  composition: Record<Outcome, number> = BATCH_COMPOSITION,
): Outcome[] {
  const batch = (Object.keys(composition) as Outcome[]).flatMap((o) => Array<Outcome>(composition[o]).fill(o));
  for (let i = batch.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [batch[i], batch[j]] = [batch[j], batch[i]];
  }
  return batch;
}

/**
 * Per-batch counts from percentage weights. Weights must be integers, multiples of 5, summing to 100
 * (a batch is 20 spins, so each 5% is exactly one slot). Returns null if the weights are not valid.
 */
export function compositionFromWeights(weights: Record<string, number>): Record<Outcome, number> | null {
  const keys = Object.keys(BATCH_COMPOSITION) as Outcome[];
  const out = {} as Record<Outcome, number>;
  let sum = 0;
  for (const k of keys) {
    const w = weights[k];
    if (!Number.isInteger(w) || w < 0 || w % 5 !== 0) return null;
    out[k] = w / 5;
    sum += w;
  }
  return sum === 100 ? out : null;
}
