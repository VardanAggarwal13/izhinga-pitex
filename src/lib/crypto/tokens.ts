import { createHmac, randomBytes } from "node:crypto";
import { getEnv } from "@/lib/env";

/** High-entropy opaque token (default 32 bytes, 43 base64url chars). */
export function newToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/** Storage form of any token or code. Only the hash is persisted. */
export function hashToken(token: string): string {
  return createHmac("sha256", getEnv().CLAIM_TOKEN_SECRET).update(token).digest("hex");
}

/**
 * The claim token is derived from the claim id with a server secret, so the participant can see the
 * same QR token again after a reload while the database only ever stores its hash.
 */
export function claimToken(claimId: string): string {
  return createHmac("sha256", getEnv().CLAIM_TOKEN_SECRET).update(`claim:${claimId}`).digest("base64url");
}

const CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford base32: no I, L, O, U

/** Short human-typable code for manual redemption, e.g. PX-7K2M-9QXA. */
export function newDisplayCode(): string {
  const bytes = randomBytes(8);
  const chars = Array.from(bytes, (b) => CODE_ALPHABET[b % 32]).join("");
  return `PX-${chars.slice(0, 4)}-${chars.slice(4)}`;
}
