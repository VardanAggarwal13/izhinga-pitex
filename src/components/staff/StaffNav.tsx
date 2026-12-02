"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Stall console tabs: one line each, current page highlighted. */
export function StaffNav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const items = [
    { href: "/staff", label: "Check-in", active: path === "/staff" },
    { href: "/staff/claims", label: "Claims", active: path.startsWith("/staff/claims") },
    ...(isAdmin ? [{ href: "/admin/dashboard", label: "Admin", active: false }] : []),
  ];
  return (
    <nav aria-label="Stall" className="flex w-full min-w-0 items-center gap-1.5 rounded-full bg-white/70 p-1 shadow-[inset_0_1px_0_#fff,0_0_0_1px_rgba(150,160,225,.3)] ">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={i.active ? "page" : undefined}
          className={`flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-full px-3 text-sm font-bold transition-colors ${
            i.active ? "bg-gradient-to-r from-[#1E7BFF] to-[#7B4DFF] text-white shadow-[0_6px_14px_-8px_rgba(60,70,220,.8)]" : "text-[#14185A] hover:bg-white"
          }`}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
