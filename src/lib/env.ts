import { z } from "zod";

const hex64 = z.string().regex(/^[0-9a-fA-F]{64}$/, "must be 64 hex characters (32 bytes)");
const secret = z.string().min(16, "must be at least 16 characters");

const schema = z.object({
  PHONE_ENCRYPTION_KEY: hex64,
  PHONE_HMAC_KEY: secret,
  CLAIM_TOKEN_SECRET: secret,
});

export type AppEnv = z.infer<typeof schema>;

/** Validated secrets. Read at call time so tests can change process.env. Never expose via NEXT_PUBLIC_. */
export function getEnv(): AppEnv {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const names = parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ");
    throw new Error(`Invalid environment: ${names}`);
  }
  return parsed.data;
}
