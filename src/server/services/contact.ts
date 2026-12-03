import { decryptPhone, maskPhone } from "@/lib/crypto/phone";
import { maskEmail } from "@/lib/validation/email";

/** The stored contact of a participant: a mobile number and an email address (a Google sign-up has only the email until they add a number). */
type ContactDoc = { encryptedPhone?: string | null; encryptedEmail?: string | null };

/** Full mobile number and email, mobile first (so the team can call a winner). Only call this where access is audited or the owner is asking. */
export function fullContact(d: ContactDoc): string {
  const parts = [d.encryptedPhone ? decryptPhone(d.encryptedPhone) : "", d.encryptedEmail ? decryptPhone(d.encryptedEmail) : ""].filter(Boolean);
  return parts.join(" / ");
}

/** "******3210 / r•••@gmail.com". */
export function maskedContact(d: ContactDoc): string {
  const parts = [d.encryptedPhone ? maskPhone(decryptPhone(d.encryptedPhone)) : "", d.encryptedEmail ? maskEmail(decryptPhone(d.encryptedEmail)) : ""].filter(Boolean);
  return parts.length ? parts.join(" / ") : "—";
}
