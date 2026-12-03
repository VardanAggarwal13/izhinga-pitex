import { randomInt } from "node:crypto";
import type { Outcome } from "@/server/models/outcomes";

export const BATCH_SIZE = 20;

/**
 * One batch of 20 first-spin outcomes: 15% 100 iZ Coins, 15% "better luck next time", 25% Gift From iZhinga
 * (gift), 25% 300 iZ Coins (coupon), 20% Lucky Draw. Keep in step with the weights in the reward config.
 */
export const BATCH_COMPOSITION: Record<Outcome, number> = {
  MILES: 3,
  RETRY: 3,
  GIFT: 5,
  COUPON: 5,
  LUCKY: 4,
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
