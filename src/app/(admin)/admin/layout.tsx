import type { ReactNode } from "react";
import { getCampaignScope, requireStaffPage } from "@/lib/auth/pages";
import { Sidebar } from "@/components/admin/Sidebar";
import { SignOut } from "@/components/admin/SignOut";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const ctx = await requireStaffPage(["admin"]);
  const { selected } = await getCampaignScope(ctx);
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar campaignId={selected?.id} user={ctx.name} />
      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-20 flex items-center justify-end gap-3 border-b border-white/60 bg-white/70 px-4 py-2 backdrop-blur md:px-8">
          <span className="text-xs text-slate-500 md:hidden">{ctx.name}</span>
          <SignOut />
        </div>
        <div className="mx-auto max-w-[1300px] p-4 md:p-8">{children}</div>
      </div>
    </div>
  );
}
