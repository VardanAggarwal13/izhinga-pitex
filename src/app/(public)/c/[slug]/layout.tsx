import type { ReactNode } from "react";

// Every visitor page of the main campaign is built once and served from the CDN (the nearest edge, not the server),
// then refreshed in the background. Other campaign slugs are built on their first visit.
export const dynamicParams = true;

export function generateStaticParams() {
  return [{ slug: process.env.NEXT_PUBLIC_DEFAULT_CAMPAIGN_SLUG || "pitex" }];
}

export default function CampaignLayout({ children }: { children: ReactNode }) {
  return children;
}
