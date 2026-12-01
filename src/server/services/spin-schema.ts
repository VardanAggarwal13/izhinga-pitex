import { z } from "zod";

/** Request body for POST /api/spins. Strict: an outcome or weights from the client is rejected. */
export const spinRequestSchema = z
  .object({
    attempt: z.union([z.literal(1), z.literal(2)]),
    idempotencyKey: z.string().min(8).max(100),
  })
  .strict();
