/**
 * Normalise an email address to the form used to recognise a person: trimmed, lower-case, without a
 * "+tag" suffix and, for Gmail, without dots. This stops one inbox from registering many times under
 * a+1@..., a.b@... and similar aliases. Returns null if the address is not usable.
 */
export function normalizeEmail(input: string): string | null {
  const raw = String(input ?? "").trim().toLowerCase();
  if (raw.length < 6 || raw.length > 254) return null;
  const at = raw.lastIndexOf("@");
  if (at < 1) return null;
  let local = raw.slice(0, at);
  let domain = raw.slice(at + 1);
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(domain)) return null;
  // The last part of the domain (.com, .in, .co.uk ...) is letters only and at least two long.
  if (!/\.[a-z]{2,}$/.test(domain)) return null;
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local) || local.startsWith(".") || local.endsWith(".") || local.includes("..")) return null;
  if (domain === "googlemail.com") domain = "gmail.com";
  local = local.split("+")[0];
  if (domain === "gmail.com") local = local.replace(/\./g, "");
  if (!local) return null;
  return `${local}@${domain}`;
}

/** "ravi.k@gmail.com" -> "r•••@gmail.com" for screens and admin lists. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at < 1) return "•••";
  return `${email[0]}•••${email.slice(at)}`;
}
