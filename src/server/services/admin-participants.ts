import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import { emailHash, phoneHash } from "@/lib/crypto/phone";
import { normalizeEmail } from "@/lib/validation/email";
import { fullContact, maskedContact } from "./contact";
import { normalizeIndianMobile } from "@/lib/validation/phone";
import { ActivityLog, Claim, Participant, Spin } from "@/server/models";
import type { Outcome } from "@/server/models/outcomes";
import { audit, type AuditActor } from "./audit";
import { cached } from "@/lib/ttl-cache";

/** The four activities a visitor can complete (the stall check-in is tracked separately as "Checked in"). */
export const ACTIVITY_KEYS = ["instagram", "facebook", "app", "rating"] as const;

export const STATUS_FILTERS = ["checked_in", "waiting", "spun", "not_spun"] as const;
export const CLAIM_FILTERS = ["pending", "claimed", "expired"] as const;

export type ParticipantFilters = {
  campaignId: string;
  q?: string;
  status?: (typeof STATUS_FILTERS)[number];
  outcome?: Outcome;
  claim?: (typeof CLAIM_FILTERS)[number];
  source?: string;
  from?: Date;
  to?: Date;
};

export type ParticipantRow = {
  id: string;
  name: string;
  maskedContact: string;
  authMethod: string;
  eligible: boolean;
  registeredAt: string | null;
  source: string | null;
  /** How many of the four activities they have done. */
  activitiesDone: number;
  outcome: string | null;
  claim: { status: string; displayCode: string } | null;
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const oid = (v: string) => new mongoose.Types.ObjectId(v);

/**
 * Turn the filters into one Mongo query on participants. Filters that depend on spins or claims are resolved first
 * into lists of participant ids. Returns null when nothing can match (so callers skip the query).
 */
async function buildMatch(f: ParticipantFilters): Promise<Record<string, unknown> | null> {
  const campaignId = oid(f.campaignId);
  const and: Record<string, unknown>[] = [{ campaignId }];

  const q = f.q?.trim();
  if (q) {
    const phone = normalizeIndianMobile(q);
    const email = q.includes("@") ? normalizeEmail(q) : null;
    and.push(phone ? { phoneHash: phoneHash(phone) } : email ? { emailHash: emailHash(email) } : { name: { $regex: escapeRegex(q).slice(0, 60), $options: "i" } });
  }
  if (f.source) and.push({ source: f.source });
  if (f.from || f.to) and.push({ registeredAt: { ...(f.from ? { $gte: f.from } : {}), ...(f.to ? { $lt: f.to } : {}) } });
  if (f.status === "checked_in") and.push({ eligibleAt: { $exists: true } });
  if (f.status === "waiting") and.push({ eligibleAt: { $exists: false } });

  if (f.status === "spun" || f.status === "not_spun") {
    const spunIds = await Spin.distinct("participantId", { campaignId, attempt: 1 });
    and.push({ _id: f.status === "spun" ? { $in: spunIds } : { $nin: spunIds } });
  }
  if (f.outcome) {
    const ids = await Spin.distinct("participantId", { campaignId, attempt: 1, outcome: f.outcome });
    if (ids.length === 0) return null;
    and.push({ _id: { $in: ids } });
  }
  if (f.claim) {
    const ids = await Claim.distinct("participantId", { campaignId, status: f.claim });
    if (ids.length === 0) return null;
    and.push({ _id: { $in: ids } });
  }
  return { $and: and };
}

type Enrichment = {
  activitiesDone: Map<string, number>;
  activityKeys: Map<string, string[]>;
  outcomes: Map<string, string>;
  claims: Map<string, { status: string; displayCode: string }>;
};

/** Load wins, claims and activity counts for one page of participants with three queries (no per-row lookups). */
async function enrich(ids: unknown[]): Promise<Enrichment> {
  if (ids.length === 0) return { activitiesDone: new Map(), activityKeys: new Map(), outcomes: new Map(), claims: new Map() };
  const [activity, spins, claims] = await Promise.all([
    ActivityLog.aggregate<{ _id: unknown; keys: string[] }>([
      { $match: { participantId: { $in: ids }, activityKey: { $in: [...ACTIVITY_KEYS] } } },
      { $group: { _id: "$participantId", keys: { $addToSet: "$activityKey" } } },
    ]),
    Spin.find({ participantId: { $in: ids }, attempt: 1 }).select("participantId outcome").lean<{ participantId: unknown; outcome: string }[]>(),
    Claim.find({ participantId: { $in: ids } }).select("participantId status displayCode").sort({ createdAt: -1 }).lean<{ participantId: unknown; status: string; displayCode: string }[]>(),
  ]);
  const claimMap = new Map<string, { status: string; displayCode: string }>();
  for (const c of claims) if (!claimMap.has(String(c.participantId))) claimMap.set(String(c.participantId), { status: c.status, displayCode: c.displayCode });
  return {
    activitiesDone: new Map(activity.map((a) => [String(a._id), a.keys.length])),
    activityKeys: new Map(activity.map((a) => [String(a._id), a.keys])),
    outcomes: new Map(spins.map((s) => [String(s.participantId), s.outcome])),
    claims: claimMap,
  };
}

type ListDoc = {
  _id: unknown;
  name: string;
  authMethod?: string;
  encryptedPhone?: string;
  encryptedEmail?: string;
  eligibleAt?: Date;
  registeredAt?: Date;
  source?: string;
};

const toRow = (d: ListDoc, e: Enrichment): ParticipantRow => ({
  id: String(d._id),
  name: d.name,
  maskedContact: maskedContact(d),
  authMethod: d.authMethod ?? "phone",
  eligible: Boolean(d.eligibleAt),
  registeredAt: d.registeredAt ? new Date(d.registeredAt).toISOString() : null,
  source: d.source ?? null,
  activitiesDone: e.activitiesDone.get(String(d._id)) ?? 0,
  outcome: e.outcomes.get(String(d._id)) ?? null,
  claim: e.claims.get(String(d._id)) ?? null,
});

const LIST_FIELDS = "name authMethod encryptedPhone encryptedEmail eligibleAt registeredAt source";

/** Paginated list with wins and claim status. Contacts are always masked here; full details need getParticipantDetail(reveal). */
export async function listParticipants(opts: ParticipantFilters & { page: number; pageSize: number }): Promise<{ items: ParticipantRow[]; total: number }> {
  const match = await buildMatch(opts);
  if (!match) return { items: [], total: 0 };
  const [docs, total] = await Promise.all([
    Participant.find(match)
      .select(LIST_FIELDS)
      .sort({ registeredAt: -1, _id: -1 })
      .skip((opts.page - 1) * opts.pageSize)
      .limit(opts.pageSize)
      .lean<ListDoc[]>(),
    Participant.countDocuments(match),
  ]);
  const e = await enrich(docs.map((d) => d._id));
  return { total, items: docs.map((d) => toRow(d, e)) };
}

export type ParticipantTotals = { registered: number; checkedIn: number; spun: number; claimed: number };

/** Headline numbers for the whole campaign (cached for a few seconds, so refreshes do not repeat the counts). */
export function participantTotals(campaignId: string): Promise<ParticipantTotals> {
  return cached(`participant-totals:${campaignId}`, 10_000, async () => {
    const id = oid(campaignId);
    const [registered, checkedIn, spun, claimed] = await Promise.all([
      Participant.countDocuments({ campaignId: id }),
      Participant.countDocuments({ campaignId: id, eligibleAt: { $exists: true } }),
      // People who spun (one per person), counting only people who still exist.
      Spin.distinct("participantId", { campaignId: id, attempt: 1 }).then((ids) => Participant.countDocuments({ campaignId: id, _id: { $in: ids } })),
      Claim.distinct("participantId", { campaignId: id, status: "claimed" }).then((ids) => Participant.countDocuments({ campaignId: id, _id: { $in: ids } })),
    ]);
    return { registered, checkedIn, spun, claimed };
  });
}

/** The sources people arrived from (for the filter dropdown). Cached for a minute. */
export function participantSources(campaignId: string): Promise<string[]> {
  return cached(`participant-sources:${campaignId}`, 60_000, async () => {
    const list = await Participant.distinct("source", { campaignId: oid(campaignId), source: { $exists: true, $ne: null } });
    return list.filter((x): x is string => typeof x === "string" && x !== "").sort();
  });
}


export type ParticipantDetail = {
  id: string;
  name: string;
  contact: string;
  contactMasked: boolean;
  authMethod: string;
  identityVerified: boolean;
  registeredAt: string | null;
  eligibleAt: string | null;
  source: string | null;
  consent: { termsVersion: string | null; termsAcceptedAt: string | null; marketing: boolean } | null;
  activities: { key: string; status: string; at: string }[];
  spins: { attempt: number; outcome: string; at: string }[];
  claims: { displayCode: string; type: string; status: string; issuedAt: string; claimedAt: string | null; expiresAt: string | null }[];
};

const iso = (d?: Date | null) => (d ? new Date(d).toISOString() : null);

/**
 * Everything about one participant for the "view" dialog. The contact stays masked unless `reveal` is true,
 * and a reveal is recorded in the audit log.
 */
export async function getParticipantDetail(id: string, reveal: boolean, actor: AuditActor): Promise<ParticipantDetail> {
  if (!mongoose.isValidObjectId(id)) throw new AppError("NOT_FOUND", "Participant not found.", 404);
  const p = await Participant.findById(id);
  if (!p) throw new AppError("NOT_FOUND", "Participant not found.", 404);
  const [activities, spins, claims] = await Promise.all([
    ActivityLog.find({ participantId: p._id }).select("activityKey status createdAt").sort({ createdAt: 1 }).lean<{ activityKey: string; status: string; createdAt: Date }[]>(),
    Spin.find({ participantId: p._id }).select("attempt outcome createdAt").sort({ attempt: 1 }).lean<{ attempt: number; outcome: string; createdAt: Date }[]>(),
    Claim.find({ participantId: p._id }).select("displayCode type status createdAt claimedAt expiresAt").sort({ createdAt: 1 }).lean<
      { displayCode: string; type: string; status: string; createdAt: Date; claimedAt?: Date; expiresAt?: Date }[]
    >(),
  ]);
  if (reveal) await audit({ actor, action: "participant.view_full", entity: "participant", entityId: id });
  return {
    id: String(p._id),
    name: p.name,
    contact: reveal ? fullContact(p) : maskedContact(p),
    contactMasked: !reveal,
    authMethod: p.authMethod ?? "phone",
    identityVerified: Boolean(p.identityVerified),
    registeredAt: iso(p.registeredAt),
    eligibleAt: iso(p.eligibleAt),
    source: p.source ?? null,
    consent: p.consent ? { termsVersion: p.consent.termsVersion ?? null, termsAcceptedAt: iso(p.consent.termsAcceptedAt), marketing: Boolean(p.consent.marketing) } : null,
    activities: activities.map((a) => ({ key: a.activityKey, status: a.status, at: a.createdAt.toISOString() })),
    spins: spins.map((s) => ({ attempt: s.attempt, outcome: s.outcome, at: s.createdAt.toISOString() })),
    claims: claims.map((c) => ({
      displayCode: c.displayCode,
      type: c.type,
      status: c.status,
      issuedAt: c.createdAt.toISOString(),
      claimedAt: iso(c.claimedAt),
      expiresAt: iso(c.expiresAt),
    })),
  };
}

export const MAX_EXPORT_ROWS = 50_000;

/** Stream-friendly generator of export rows: reads participants in batches of 500 and enriches each batch together. */
export async function* exportParticipantRows(f: ParticipantFilters, includeContact: boolean): AsyncGenerator<{
  doc: ListDoc & { consent?: { marketing?: boolean; termsVersion?: string } };
  contact: string;
  e: Enrichment;
  activityKeys: string[];
}> {
  const match = await buildMatch(f);
  if (!match) return;
  const cursor = Participant.find(match)
    .select(`${LIST_FIELDS} consent`)
    .sort({ registeredAt: 1, _id: 1 })
    .limit(MAX_EXPORT_ROWS)
    .lean<(ListDoc & { consent?: { marketing?: boolean; termsVersion?: string } })[]>()
    .cursor({ batchSize: 500 });
  let batch: (ListDoc & { consent?: { marketing?: boolean; termsVersion?: string } })[] = [];
  const flush = async function* () {
    if (batch.length === 0) return;
    const ids = batch.map((d) => d._id);
    const e = await enrich(ids);
    for (const doc of batch) yield { doc, contact: includeContact ? fullContact(doc) : maskedContact(doc), e, activityKeys: e.activityKeys.get(String(doc._id)) ?? [] };
    batch = [];
  };
  for await (const doc of cursor) {
    batch.push(doc);
    if (batch.length >= 500) yield* flush();
  }
  yield* flush();
}
