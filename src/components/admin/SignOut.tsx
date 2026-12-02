"use client";

import { useRouter } from "next/navigation";
import { adminAuthClient } from "@/lib/auth/admin-client";

export function SignOut() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn-outline btn-sm shrink-0 whitespace-nowrap"
      onClick={async () => {
        await adminAuthClient.signOut().catch(() => undefined);
        router.replace("/admin");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
