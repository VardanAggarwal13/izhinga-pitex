import { ActivityLog, Campaign, Claim, Participant, Spin } from "@/server/models";
import { maskedContact } from "./contact";
import { AppError } from "@/lib/http";

export type ParticipantState = {
  participant: { id: string; name: string; maskedContact: string; eligible: boolean; registeredAt: string | null };
  campaign: { slug: string; title: string; status: string; bonusEnabled: boolean };
  activities: Record<string, "clicked" | "self_reported" | "verified">;
  spins: { id: string; attempt: number; outcome: string; createdAt: string }[];
  rewards: { id: string; type: string; status: string; displayCode: string; expiresAt: string | null }[];
};

const RANK = { clicked: 1, self_reported: 2, verified: 3 } as const;

/** Everything the participant UI needs to resume where the visitor left off. No future outcomes. */
export async function getParticipantState(participantId: string): Promise<ParticipantState> {
  const p = await Participant.findById(participantId);
  if (!p) throw new AppError("UNAUTHENTICATED", "Please register to continue.", 401);
  const campaign = await Campaign.findById(p.campaignId);
  if (!campaign) throw new AppError("NOT_FOUND", "Campaign not found.", 404);

  const [logs, spins, claims] = await Promise.all([
    ActivityLog.find({ participantId: p._id, activityKey: { $ne: "checkin" } }),
    Spin.find({ participantId: p._id }).sort({ attempt: 1 }),
    Claim.find({ participantId: p._id }),
  ]);

  const activities: ParticipantState["activities"] = {};
  for (const l of logs) {
    const cur = activities[l.activityKey];
    if (!cur || RANK[l.status as keyof typeof RANK] > RANK[cur]) activities[l.activityKey] = l.status;
  }

  return {
    participant: {
      id: String(p._id),
      name: p.name,
      maskedContact: maskedContact(p),
      eligible: Boolean(p.eligibleAt),
      registeredAt: p.registeredAt ? p.registeredAt.toISOString() : null,
    },
    campaign: {
      slug: campaign.slug,
      title: campaign.title,
      status: campaign.status,
      bonusEnabled: campaign.bonusEnabled,
    },
    activities,
    spins: spins.map((s) => ({
      id: String(s._id),
      attempt: s.attempt,
      outcome: s.outcome,
      createdAt: s.createdAt.toISOString(),
    })),
    rewards: claims.map((c) => ({
      id: String(c._id),
      type: c.type,
      status: c.status,
      displayCode: c.displayCode,
      expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
    })),
  };
}
