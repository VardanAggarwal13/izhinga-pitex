import mongoose from "mongoose";
import { maskedContact } from "./contact";
import { ActivityLog, Claim, Participant, Spin } from "@/server/models";

export type SpinRow = {
  id: string;
  participant: string;
  maskedContact: string;
  attempt: number;
  outcome: string;
  createdAt: string;
  claimStatus: string | null;
};

/** Immutable spin history (read-only). First vs bonus can be filtered. */
export async function listSpins(opts: {
  campaignId: string;
  attempt?: 1 | 2;
  page: number;
  pageSize: number;
}): Promise<{ items: SpinRow[]; total: number }> {
  const filter: Record<string, unknown> = { campaignId: new mongoose.Types.ObjectId(opts.campaignId) };
  if (opts.attempt) filter.attempt = opts.attempt;
  const [docs, total] = await Promise.all([
    Spin.find(filter)
      .select("participantId attempt outcome createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .skip((opts.page - 1) * opts.pageSize)
      .limit(opts.pageSize)
      .lean<{ _id: unknown; participantId: unknown; attempt: number; outcome: string; createdAt: Date }[]>(),
    Spin.countDocuments(filter),
  ]);
  const [people, claims] = docs.length
    ? await Promise.all([
        Participant.find({ _id: { $in: docs.map((d) => d.participantId) } })
          .select("name authMethod encryptedPhone encryptedEmail")
          .lean<{ _id: unknown; name: string; authMethod?: string; encryptedPhone?: string; encryptedEmail?: string }[]>(),
        Claim.find({ spinId: { $in: docs.map((d) => d._id) } })
          .select("spinId status")
          .lean<{ spinId: unknown; status: string }[]>(),
      ])
    : [[], []];
  const person = new Map(people.map((p) => [String(p._id), p]));
  const claim = new Map(claims.map((c) => [String(c.spinId), c.status]));
  return {
    total,
    items: docs.map((s) => {
      const p = person.get(String(s.participantId));
      return {
        id: String(s._id),
        participant: p?.name ?? "—",
        maskedContact: p ? maskedContact(p) : "—",
        attempt: s.attempt,
        outcome: s.outcome,
        createdAt: new Date(s.createdAt).toISOString(),
        claimStatus: claim.get(String(s._id)) ?? null,
      };
    }),
  };
}

/** Per-activity counts. A click is never shown as a verified follow/install/rating. */
export async function getActivitySummary(campaignId: string) {
  const groups = await ActivityLog.aggregate([
    { $match: { campaignId: new mongoose.Types.ObjectId(campaignId) } },
    { $group: { _id: { key: "$activityKey", status: "$status" }, n: { $sum: 1 } } },
  ]);
  const get = (key: string, status: string) => groups.find((g) => g._id.key === key && g._id.status === status)?.n ?? 0;
  return ["instagram", "facebook", "app", "rating", "checkin"].map((key) => ({
    key,
    clicked: get(key, "clicked"),
    selfReported: get(key, "self_reported"),
    verified: get(key, "verified"),
  }));
}
