import type { ReactNode } from "react";
import { requireStaffPage } from "@/lib/auth/pages";
import { StaffNav } from "@/components/staff/StaffNav";
import { SignOut } from "@/components/admin/SignOut";
import { Wordmark } from "@/components/ui/Wordmark";

export const dynamic = "force-dynamic";

export default async function StaffLayout({ children }: { children: ReactNode }) {
  const ctx = await requireStaffPage(["admin", "staff"]);
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-10 pt-4">
      <header className="mb-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <Wordmark
            suffix={
              <>
                <span className="hidden min-[380px]:inline">Stall console</span>
                <span className="min-[380px]:hidden">Stall</span>
              </>
            }
          />
          <SignOut />
        </div>
        <StaffNav isAdmin={ctx.role === "admin"} />
      </header>
      <p className="mb-4 text-xs font-medium text-[#4F559B]">Signed in as {ctx.name}</p>
      {children}
    </div>
  );
}
