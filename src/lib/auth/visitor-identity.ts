import { AppError } from "@/lib/http";
import { emailHash, phoneHash } from "@/lib/crypto/phone";
import { normalizeEmail } from "@/lib/validation/email";
import { normalizeIndianMobile } from "@/lib/validation/phone";

/**
 * The address a visitor signs in with inside better-auth. It is derived from a keyed hash of their email or mobile
 * number, never the real value, so the auth tables hold no personal contact details (those stay encrypted on the
 * participant). The same inbox gives the same address whether they used a password or Google.
 */
export function visitorLoginEmail(channel: "email" | "phone", contact: string): string {
  if (channel === "email") {
    const email = normalizeEmail(contact);
    if (!email) throw new AppError("INVALID_EMAIL", "Enter a valid email address.", 400);
    return `${emailHash(email)}@visitor.invalid`;
  }
  const phone = normalizeIndianMobile(contact);
  if (!phone) throw new AppError("INVALID_PHONE", "Enter a valid 10-digit Indian mobile number.", 400);
  return `${phoneHash(phone)}@visitor.invalid`;
}
