"use client";

import { RefreshCw } from "lucide-react";
import { Card, GradientButton, Shell } from "@/components/customer/ui";

/** Shown instead of a raw 500 page when something on the server fails (for example the database is unreachable). */
export default function CampaignError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Shell title="We hit a snag" subtitle="Something went wrong on our side. Your spin is safe: nothing was lost or doubled.">
      <Card>
        <p className="text-[0.9375rem] leading-[1.7] text-[#3A3F86]">Please try again in a moment. If it keeps happening, ask a member of the iZhinga team at the stall.</p>
        <GradientButton onClick={reset}>
          <RefreshCw size={18} aria-hidden="true" /> Try again
        </GradientButton>
      </Card>
    </Shell>
  );
}
