import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { getEnv } from "@/lib/env";

/** Deterministic HMAC used for lookups and the unique (campaign, phone) index. */
export function phoneHash(phone: string): string {
  return createHmac("sha256", getEnv().PHONE_HMAC_KEY).update(phone).digest("hex");
}

/** AES-256-GCM. Output is base64url(iv | tag | ciphertext). */
export function encryptPhone(phone: string): string {
  const key = Buffer.from(getEnv().PHONE_ENCRYPTION_KEY, "hex");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(phone, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ct]).toString("base64url");
}

export function decryptPhone(payload: string): string {
  const key = Buffer.from(getEnv().PHONE_ENCRYPTION_KEY, "hex");
  const raw = Buffer.from(payload, "base64url");
  const decipher = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
}

/** "9876543210" -> "******3210" for admin lists. */
export function maskPhone(phone: string): string {
  const last4 = phone.slice(-4);
  return "*".repeat(Math.max(0, phone.length - 4)) + last4;
}

/** Generic aliases for encrypting other small secrets (for example a token or key). */
export { encryptPhone as encryptText, decryptPhone as decryptText };

/** Deterministic HMAC of a normalised email, used for lookups and the unique (campaign, email) index. */
export function emailHash(email: string): string {
  return createHmac("sha256", getEnv().PHONE_HMAC_KEY).update(`email:${email}`).digest("hex");
}
