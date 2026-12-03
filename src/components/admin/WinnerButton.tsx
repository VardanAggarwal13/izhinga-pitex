"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trophy } from "lucide-react";
import { api, ApiError } from "@/lib/client/api";
import { btnGhost } from "./ui";
import { useToast } from "./Toaster";

/** Confirm or un-confirm a Lucky Draw winner. */
export function WinnerButton({ claimId, winner }: { claimId: string; winner: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (winner && !window.confirm("Remove this person from the winners?")) return;
    setBusy(true);
    try {
      await api(`/api/admin/claims/${claimId}`, { json: { winner: !winner } });
      toast.show(winner ? "Removed from the winners." : "Winner confirmed.");
      router.refresh();
    } catch (e) {
      toast.show(e instanceof ApiError ? e.message : "Could not save. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={toggle} disabled={busy} className={`${btnGhost} !min-h-9 !px-3 !py-1 text-xs`}>
      {winner ? "Undo" : <><Trophy size={13} aria-hidden="true" className="mr-1 inline" />Confirm winner</>}
    </button>
  );
}
