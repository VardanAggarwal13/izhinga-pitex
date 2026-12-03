/**
 * The campaign settings may hold the full live address of this site's own terms or privacy page
 * (https://izhinga.travel/terms). On localhost, a preview or any other domain that would send the visitor to the live
 * site, so an address that is just this site's own page is turned into the local path (/terms). Other addresses
 * (a different website) are kept as they are.
 */
export function legalHref(url: string | null | undefined, kind: "terms" | "privacy"): string | null {
  const u = url?.trim();
  if (!u) return null;
  return new RegExp(`^(https?://(www\.)?izhinga\.travel)?/${kind}/?$`, "i").test(u) ? `/${kind}` : u;
}
