/**
 * Public addresses of the participant pages.
 *
 * The main campaign (NEXT_PUBLIC_DEFAULT_CAMPAIGN_SLUG, default "pitex") lives at clean addresses:
 * "/", "/register", "/activities", "/spin", "/reward". Any other campaign keeps
 * "/c/<slug>/...". next.config.ts maps the clean addresses onto the /c/<slug> pages and redirects the
 * old /c/<default>/... addresses to the clean ones.
 */
export const DEFAULT_SLUG = process.env.NEXT_PUBLIC_DEFAULT_CAMPAIGN_SLUG || "pitex";

/** "" for the default campaign, "/c/<slug>" for the others. Append "/page" to it. */
export function campaignBase(slug: string): string {
  return slug.toLowerCase() === DEFAULT_SLUG.toLowerCase() ? "" : `/c/${slug}`;
}

/** The campaign's front page: "/" for the default campaign. */
export function campaignHome(slug: string): string {
  return campaignBase(slug) || "/";
}
