import { AppError } from "@/lib/http";
import { ActivityLog, AuditLog, Campaign, Participant } from "@/server/models";
import { ACTIVITY_KEYS, type ActivityKey } from "./activity-schema";

/**
 * Record an optional promotional activity. It never affects eligibility and a click is never
 * treated as verified proof of a follow, install or rating (Spec §2).
 */
export async function recordActivity(
  participantId: string,
  key: ActivityKey,
  status: "clicked" | "self_reported",
): Promise<void> {
  if (!ACTIVITY_KEYS.includes(key)) throw new AppError("INVALID_ACTIVITY", "Unknown activity.", 400);
  if (status !== "clicked" && status !== "self_reported") {
    throw new AppError("INVALID_STATUS", "Status not allowed.", 400);
  }
  const p = await Participant.findById(participantId).select("campaignId");
  if (!p) throw new AppError("NOT_FOUND", "Participant not found.", 404);
  await ActivityLog.updateOne(
    { participantId: p._id, activityKey: key, status },
    { $setOnInsert: { campaignId: p.campaignId, actor: "participant" } },
    { upsert: true },
  );
}

async function markEligible(participantId: string, staffId: string | null) {
  const now = new Date();
  const res = await Participant.updateOne(
    { _id: participantId, eligibleAt: { $exists: false } },
    { $set: { eligibleAt: now, ...(staffId ? { staffId } : {}) } },
  );
  return res.modifiedCount > 0 ? now : null;
}

/** Staff confirms independent participation at the stall. `staffCampaignId` is the campaign the staff member may act in. */
export async function confirmCheckIn(participantId: string, staffId: string, staffCampaignId: string): Promise<void> {
  const p = await Participant.findById(participantId).select("campaignId");
  if (!p) throw new AppError("NOT_FOUND", "Participant not found.", 404);
  if (String(p.campaignId) !== String(staffCampaignId)) throw new AppError("FORBIDDEN", "Not allowed for this campaign.", 403);

  const newly = await markEligible(participantId, staffId);
  await ActivityLog.updateOne(
    { participantId: p._id, activityKey: "checkin", status: "verified" },
    { $setOnInsert: { campaignId: p.campaignId, actor: `staff:${staffId}` } },
    { upsert: true },
  );
  if (newly) {
    await AuditLog.create({
      actorId: staffId,
      action: "participant.check_in",
      entity: "participant",
      entityId: participantId,
      diff: { eligibleAt: newly.toISOString() },
    });
  }
}

/** Free check-in mode (configured by an admin): the participant unlocks the spin themselves. */
export async function selfCheckIn(participantId: string, knownCampaignId?: string): Promise<void> {
  const campaignId =
    knownCampaignId ??
    String((await Participant.findById(participantId).select("campaignId").lean<{ campaignId: unknown } | null>())?.campaignId ?? "");
  if (!campaignId) throw new AppError("NOT_FOUND", "Participant not found.", 404);
  const campaign = await Campaign.findById(campaignId).select("eligibilityMode").lean<{ eligibilityMode?: string } | null>();
  if (campaign?.eligibilityMode !== "free_checkin") {
    throw new AppError("FORBIDDEN", "Please ask the stall team to check you in.", 403);
  }
  const [newly] = await Promise.all([
    markEligible(participantId, null),
    ActivityLog.updateOne(
      { participantId, activityKey: "checkin", status: "self_reported" },
      { $setOnInsert: { campaignId, actor: "participant", evidence: { mode: "free_checkin" } } },
      { upsert: true },
    ),
  ]);
  if (newly) {
    await AuditLog.create({ actorLabel: "participant", action: "participant.free_check_in", entity: "participant", entityId: participantId });
  }
}
