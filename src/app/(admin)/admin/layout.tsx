import type { ReactNode } from "react";
import { getAdminSession, getCampaignScope } from "@/lib/auth/pages";
import { Sidebar } from "@/components/admin/Sidebar";
import { SignOut } from "@/components/admin/SignOut";
import { ToastProvider } from "@/components/admin/Toaster";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Signed out: show the page as it is (the sign-in form at /admin) without the dashboard frame.
  const session = await getAdminSession();
  if (session.kind !== "ok") return <ToastProvider>{children}</ToastProvider>;
  const ctx = session.ctx;
  const { selected } = await getCampaignScope(ctx);
  return (
    <ToastProvider>
    <div className="page-bg flex min-h-screen flex-col md:flex-row">
      <Sidebar campaignId={selected?.id} user={ctx.name} />
      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-20 hidden items-center justify-end gap-3 border-b border-white/60 bg-white/70 px-4 py-2 backdrop-blur md:flex md:px-8">
          <SignOut />
        </div>
        <div className="mx-auto max-w-[1300px] p-4 md:p-8">{children}</div>
      </div>
    </div>
    </ToastProvider>
  );
}
