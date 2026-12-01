/**
 * Normalise an Indian mobile number typed in any common format to its 10-digit form.
 * Accepts: 9876543210, 09876543210, +91 98765-43210, 91 9876543210. Returns null if invalid.
 */
export function normalizeIndianMobile(input: string): string | null {
  let digits = String(input ?? "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}
