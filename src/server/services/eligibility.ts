import { Participant } from "@/server/models";

/** Eligibility only ever comes from an independent check-in (staff confirmation or free check-in mode). */
export async function isEligible(participantId: string): Promise<boolean> {
  const p = await Participant.findById(participantId).select("eligibleAt");
  return Boolean(p?.eligibleAt);
}
