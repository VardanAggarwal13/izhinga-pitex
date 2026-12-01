"use client";

import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";

export function SignOut() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="min-h-11 shrink-0 whitespace-nowrap rounded-lg border border-[#dbe4ef] bg-white px-3 text-sm font-semibold"
      onClick={async () => {
        await api("/api/staff/logout", { method: "POST", json: {} }).catch(() => undefined);
        router.replace("/staff/login");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
