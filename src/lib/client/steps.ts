import { campaignBase } from "@/lib/client/paths";
import type { ParticipantState } from "@/server/services/participant";

/** Where a returning participant should land, based on what they have already done. */
export function nextStepPath(slug: string, state: Pick<ParticipantState, "participant" | "spins">): string {
  if (state.spins.length > 0) return `${campaignBase(slug)}/reward`;
  if (state.participant.eligible) return `${campaignBase(slug)}/spin`;
  return `${campaignBase(slug)}/activities`;
}
