import { normalizeEmail } from "./email";
import { normalizeIndianMobile } from "./phone";

/**
 * Field checks for the sign-up and sign-in form. Each returns an error message, or null when the value is fine.
 * The form and the server both call these, so the rules cannot drift apart.
 */

export const NAME_MIN = 2;
export const NAME_MAX = 60;
export const PASSWORD_MIN = 8;
/** bcrypt only reads the first 72 bytes, so longer passwords would silently be cut. */
export const PASSWORD_MAX = 72;

/** Collapse runs of spaces and trim, the way the name is stored. */
export const cleanName = (v: string) => String(v ?? "").trim().replace(/\s+/g, " ");

export function nameError(input: string): string | null {
  const v = cleanName(input);
  if (!v) return "Please enter your full name";
  if (v.length < NAME_MIN) return `Your name needs at least ${NAME_MIN} letters`;
  if (v.length > NAME_MAX) return `Your name can be at most ${NAME_MAX} characters`;
  // Letters in any language and single spaces between words. No digits, symbols, emails or links.
  if (!/^[\p{L}\p{M}]+( [\p{L}\p{M}]+)*$/u.test(v)) return "Use letters only. Digits and symbols aren't allowed in a name";
  return null;
}

/** Keep only digits as the visitor types or pastes, and drop a leading +91, 91 or 0 so the box holds the 10 digits. */
export function phoneDigits(input: string): string {
  let d = String(input ?? "").replace(/\D/g, "");
  if (d.length > 10 && d.startsWith("91")) d = d.slice(2);
  else if (d.length > 10 && d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 10);
}

export function mobileError(input: string): string | null {
  const d = String(input ?? "").replace(/\D/g, "");
  if (!d) return "Enter your mobile number";
  const ten = phoneDigits(d);
  if (ten.length < 10) return `Enter all 10 digits (you've entered ${ten.length})`;
  if (!/^[6-9]/.test(ten)) return "An Indian mobile number starts with 6, 7, 8 or 9";
  if (/^(\d)\1{9}$/.test(ten) || ten === "9876543210" || ten === "6789012345") return "That doesn't look like a real mobile number";
  return normalizeIndianMobile(ten) ? null : "Enter a valid 10-digit Indian mobile number";
}

export function emailError(input: string): string | null {
  const v = String(input ?? "").trim();
  if (!v) return "Enter your email address";
  if (/\s/.test(v)) return "An email address can't contain spaces";
  if (v.length > 254) return "That email address is too long";
  if (!v.includes("@")) return "An email address needs an @ (for example name@example.com)";
  return normalizeEmail(v) ? null : "Enter a valid email address, like name@example.com";
}

export function contactError(channel: "email" | "phone", input: string): string | null {
  return channel === "email" ? emailError(input) : mobileError(input);
}

/** Rule for a NEW password (sign-up): at least 8 characters, nothing else. Sign-in only checks that something was typed. */
export function passwordError(password: string): string | null {
  const v = String(password ?? "");
  if (v.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters`;
  if (v.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters`;
  return null;
}
