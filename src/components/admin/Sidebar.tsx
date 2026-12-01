"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { BarChart3, ClipboardList, FileDown, Gift, Megaphone, ScrollText, Settings, Sparkles, UserRound, Users } from "lucide-react";
import { Wordmark } from "@/components/ui/Wordmark";

export const ADMIN_NAV = [
  { href: "/admin", label: "Overview", Icon: BarChart3 },
  { href: "/admin/participants", label: "Participants", Icon: Users },
  { href: "/admin/activities", label: "Activities", Icon: Megaphone },
  { href: "/admin/spins", label: "Spin history", Icon: Sparkles },
  { href: "/admin/rewards", label: "Rewards & stock", Icon: Gift },
  { href: "/admin/campaigns", label: "Campaigns", Icon: ClipboardList },
  { href: "/admin/team", label: "Team", Icon: UserRound },
  { href: "/admin/reports", label: "Reports", Icon: FileDown },
  { href: "/admin/audit", label: "Audit logs", Icon: ScrollText },
  { href: "/admin/settings", label: "Settings", Icon: Settings },
] as const;

export function Sidebar({ campaignId, user }: { campaignId?: string; user: string }) {
  const path = usePathname();
  const suffix = campaignId ? `?c=${campaignId}` : "";
  const nav = useRef<HTMLElement>(null);
  // On phones the menu scrolls sideways: keep the current page's pill in view.
  useEffect(() => {
    nav.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [path]);
  return (
    <aside className="side-dark w-full shrink-0 md:sticky md:top-0 md:h-screen md:w-60 md:overflow-y-auto">
      <div className="flex items-center justify-between px-5 py-4 md:block md:pb-5 md:pt-6">
        <Wordmark tone="light" suffix="Admin" />
        <p className="hidden pt-2 text-xs text-[#9fb0d6] md:block">{user}</p>
      </div>
      <nav ref={nav} aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 [scrollbar-width:none] max-md:[mask-image:linear-gradient(to_right,transparent,#000_16px,#000_calc(100%-40px),transparent)] md:block md:space-y-1 md:pb-8">
        {ADMIN_NAV.map(({ href, label, Icon }) => {
          const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
          return (
            <Link
              key={href}
              href={`${href}${suffix}`}
              aria-current={active ? "page" : undefined}
              className="side-link flex min-h-11 items-center gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#c9d3ec]"
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
