import { decryptPhone, maskPhone } from "@/lib/crypto/phone";
import { maskEmail } from "@/lib/validation/email";

/** The stored contact of a participant: a phone number or an email address, whichever they signed up with. */
type ContactDoc = { encryptedPhone?: string | null; encryptedEmail?: string | null };

/** Full contact (phone or email). Only call this where access is audited or the owner is asking. */
export function fullContact(d: ContactDoc): string {
  if (d.encryptedEmail) return decryptPhone(d.encryptedEmail);
  if (d.encryptedPhone) return decryptPhone(d.encryptedPhone);
  return "";
}

/** "******3210" for a phone, "r•••@gmail.com" for an email. */
export function maskedContact(d: ContactDoc): string {
  if (d.encryptedEmail) return maskEmail(decryptPhone(d.encryptedEmail));
  if (d.encryptedPhone) return maskPhone(decryptPhone(d.encryptedPhone));
  return "—";
}
