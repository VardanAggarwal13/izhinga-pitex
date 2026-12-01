import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import { emailHash, phoneHash } from "@/lib/crypto/phone";
import { normalizeEmail } from "@/lib/validation/email";
import { fullContact, maskedContact } from "./contact";
import { normalizeIndianMobile } from "@/lib/validation/phone";
import { Participant, Spin } from "@/server/models";
import { audit, type AuditActor } from "./audit";

export type ParticipantRow = {
  id: string;
  name: string;
  maskedContact: string;
  eligible: boolean;
  registeredAt: string | null;
  source: string | null;
  outcome: string | null;
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Paginated list. Phone numbers are always masked here; full details need getParticipantFull (audited). */
export async function listParticipants(opts: {
  campaignId: string;
  q?: string;
  waitingOnly?: boolean;
  page: number;
  pageSize: number;
}): Promise<{ items: ParticipantRow[]; total: number }> {
  const filter: Record<string, unknown> = { campaignId: new mongoose.Types.ObjectId(opts.campaignId) };
  if (opts.waitingOnly) filter.eligibleAt = { $exists: false };
  const q = opts.q?.trim();
  if (q) {
    const phone = normalizeIndianMobile(q);
    const email = q.includes("@") ? normalizeEmail(q) : null;
    filter.$or = phone ? [{ phoneHash: phoneHash(phone) }] : email ? [{ emailHash: emailHash(email) }] : [{ name: { $regex: escapeRegex(q).slice(0, 60), $options: "i" } }];
  }
  const [docs, total] = await Promise.all([
    Participant.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((opts.page - 1) * opts.pageSize)
      .limit(opts.pageSize),
    Participant.countDocuments(filter),
  ]);
  const spins = await Spin.find({ participantId: { $in: docs.map((d) => d._id) }, attempt: 1 });
  const outcomeOf = new Map(spins.map((s) => [String(s.participantId), s.outcome as string]));
  return {
    total,
    items: docs.map((d) => ({
      id: String(d._id),
      name: d.name,
      maskedContact: maskedContact(d),
      eligible: Boolean(d.eligibleAt),
      registeredAt: d.registeredAt ? d.registeredAt.toISOString() : null,
      source: d.source ?? null,
      outcome: outcomeOf.get(String(d._id)) ?? null,
    })),
  };
}

/** Full (unmasked) details. Every call is recorded in the audit log. */
export async function getParticipantFull(id: string, actor: AuditActor) {
  if (!mongoose.isValidObjectId(id)) throw new AppError("NOT_FOUND", "Participant not found.", 404);
  const p = await Participant.findById(id);
  if (!p) throw new AppError("NOT_FOUND", "Participant not found.", 404);
  await audit({ actor, action: "participant.view_full", entity: "participant", entityId: id });
  return {
    id: String(p._id),
    name: p.name,
    phone: fullContact(p),
    authMethod: p.authMethod ?? "phone",
    consent: p.consent ?? null,
    registeredAt: p.registeredAt ? p.registeredAt.toISOString() : null,
    eligibleAt: p.eligibleAt ? p.eligibleAt.toISOString() : null,
    source: p.source ?? null,
  };
}
