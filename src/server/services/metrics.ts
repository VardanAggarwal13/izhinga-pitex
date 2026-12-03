import mongoose from "mongoose";
import { cached } from "@/lib/ttl-cache";
import { Campaign, Claim, Coupon, EventLog, Inventory, Outbox, Participant, RewardConfig, Spin, OUTCOMES, type Outcome } from "@/server/models";
import { BATCH_COMPOSITION, BATCH_SIZE, compositionFromWeights } from "@/server/services/allocation/batch";

export type OverviewFilter = { campaignId: string; from?: Date; to?: Date; source?: string; staffId?: string };

export type OverviewDTO = {
  generatedAt: string;
  /** Raw QR scans vs distinct anonymous sessions (not guaranteed unique people). null when a staff filter is on. */
  scans: { raw: number; distinctSessions: number } | null;
  registrations: number;
  eligible: number;
  firstSpins: number;
  bonusSpins: number;
  /** Stall-claimable rewards only (GIFT, LUCKY). rate = claimed / issued, null when none issued. */
  claims: { issued: number; claimed: number; pending: number; rate: number | null };
  allocation: { outcome: Outcome; actual: number; actualShare: number; targetShare: number; deviation: number }[];
  stock: { sku: string; outcome: string; label?: string; available: number; reserved: number; fulfilled: number }[];
  coupons: { issued: number; redeemed: number; pending: number; failed: number };
  miles: { credited: number; failed: number; pending: number };
  daily: { date: string; registrations: number; firstSpins: number }[];
};

const STALL_CLAIMABLE = ["GIFT", "LUCKY"];
const oid = (id: string) => new mongoose.Types.ObjectId(id);

function range(from?: Date, to?: Date) {
  if (!from && !to) return undefined;
  return { ...(from ? { $gte: from } : {}), ...(to ? { $lt: to } : {}) };
}

/**
 * Shared filter resolution so the dashboard and CSV exports always agree (Spec §12: CSV filters match
 * dashboard counts). Source and staff filters restrict every metric to those participants.
 */
export async function resolveFilters(f: OverviewFilter) {
  const campaignId = oid(f.campaignId);
  const r = range(f.from, f.to);
  const attributed = Boolean(f.source || f.staffId);
  const pf: Record<string, unknown> = { campaignId };
  if (f.source) pf.source = f.source;
  if (f.staffId) pf.staffId = oid(f.staffId);
  const ids = attributed ? await Participant.distinct("_id", pf) : null;
  const byParticipant = ids ? { participantId: { $in: ids } } : {};
  return {
    campaignId,
    r,
    pf,
    byParticipant,
    participantMatch: { ...pf, registeredAt: r ?? { $exists: true } },
    spinMatch: { campaignId, ...byParticipant, ...(r ? { createdAt: r } : {}) },
    claimMatch: { campaignId, type: { $in: STALL_CLAIMABLE }, ...byParticipant, ...(r ? { createdAt: r } : {}) },
  };
}

/** Dashboard metrics (Spec §8). Date filters are IST day boundaries already converted to UTC. */
async function computeOverview(f: OverviewFilter): Promise<OverviewDTO> {
  const { campaignId, r, pf, spinMatch, claimMatch } = await resolveFilters(f);
  const scanMatch = { campaignId, type: "scan", ...(f.source ? { source: f.source } : {}), ...(r ? { createdAt: r } : {}) };

  const [registrations, eligible, spinGroups, claimGroups, scanFacets, stock, couponGroups, milesGroups, dailyRegs, dailySpins, campaignDoc] =
    await Promise.all([
      Participant.countDocuments({ ...pf, ...(r ? { registeredAt: r } : {}) }),
      Participant.countDocuments({ ...pf, eligibleAt: r ?? { $exists: true } }),
      Spin.aggregate([{ $match: spinMatch }, { $group: { _id: { attempt: "$attempt", outcome: "$outcome" }, n: { $sum: 1 } } }]),
      Claim.aggregate([{ $match: claimMatch }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
      f.staffId
        ? Promise.resolve(null)
        : EventLog.aggregate<{ raw: { n: number }[]; distinct: { n: number }[] }>([
            { $match: scanMatch },
            {
              $facet: {
                raw: [{ $count: "n" }],
                distinct: [{ $group: { _id: "$anonymousSession" } }, { $count: "n" }],
              },
            },
          ]),
      Inventory.find({ campaignId })
        .select("sku outcome label available reserved fulfilled")
        .sort({ sku: 1 })
        .lean<{ sku: string; outcome: string; label?: string; available: number; reserved: number; fulfilled: number }[]>(),
      Coupon.aggregate([{ $match: { campaignId } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
      Outbox.aggregate([{ $match: { campaignId, type: "MILES_CREDIT" } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
      Participant.aggregate([
        { $match: { ...pf, registeredAt: r ?? { $exists: true } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$registeredAt", timezone: "Asia/Kolkata" } }, n: { $sum: 1 } } },
      ]),
      Spin.aggregate([
        { $match: { ...spinMatch, attempt: 1 } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Kolkata" } }, n: { $sum: 1 } } },
      ]),
      Campaign.findById(campaignId).select("configVersion").lean<{ configVersion: number } | null>(),
    ]);

  const first: Record<string, number> = {};
  let firstSpins = 0;
  let bonusSpins = 0;
  for (const g of spinGroups) {
    if (g._id.attempt === 1) {
      first[g._id.outcome] = g.n;
      firstSpins += g.n;
    } else bonusSpins += g.n;
  }

  // Targets follow the active reward configuration (default: spec §5 composition).
  const cfg = campaignDoc
    ? await RewardConfig.findOne({ campaignId, version: campaignDoc.configVersion })
        .select("weights")
        .lean<{ weights?: Map<string, number> | Record<string, number> } | null>()
    : null;
  const rawWeights = cfg?.weights
    ? cfg.weights instanceof Map
      ? Object.fromEntries(cfg.weights)
      : cfg.weights
    : null;
  const composition = (rawWeights && compositionFromWeights(rawWeights)) || BATCH_COMPOSITION;

  const allocation = OUTCOMES.map((outcome) => {
    const actual = first[outcome] ?? 0;
    const targetShare = (composition[outcome] / BATCH_SIZE) * 100;
    const actualShare = firstSpins > 0 ? (actual / firstSpins) * 100 : 0;
    return { outcome, actual, actualShare, targetShare, deviation: actualShare - targetShare };
  });

  const count = (groups: { _id: string; n: number }[], key: string) => groups.find((g) => g._id === key)?.n ?? 0;
  const claimed = count(claimGroups, "claimed");
  const pending = count(claimGroups, "pending");
  const issued = claimGroups.reduce((s, g) => s + g.n, 0);

  const days = new Map<string, { registrations: number; firstSpins: number }>();
  for (const d of dailyRegs) days.set(d._id, { registrations: d.n, firstSpins: 0 });
  for (const d of dailySpins) days.set(d._id, { registrations: days.get(d._id)?.registrations ?? 0, firstSpins: d.n });

  const scans = scanFacets
    ? {
        raw: scanFacets[0]?.raw[0]?.n ?? 0,
        distinctSessions: scanFacets[0]?.distinct[0]?.n ?? 0,
      }
    : null;

  return {
    generatedAt: new Date().toISOString(),
    scans,
    registrations,
    eligible,
    firstSpins,
    bonusSpins,
    claims: { issued, claimed, pending, rate: issued > 0 ? claimed / issued : null },
    allocation,
    stock: stock.map((s) => ({ sku: s.sku, outcome: s.outcome, label: s.label, available: s.available, reserved: s.reserved, fulfilled: s.fulfilled })),
    coupons: {
      // Only integration-confirmed states count as issued/redeemed (Spec §8).
      issued: count(couponGroups, "issued"),
      redeemed: count(couponGroups, "redeemed"),
      pending: count(couponGroups, "pending"),
      failed: count(couponGroups, "failed"),
    },
    miles: { credited: count(milesGroups, "done"), failed: count(milesGroups, "failed"), pending: count(milesGroups, "pending") },
    daily: [...days.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, v]) => ({ date, ...v })),
  };
}

/** The overview numbers, kept for a few seconds per filter set so auto-refresh and several open dashboards share one set of aggregations. */
export function getOverview(f: OverviewFilter) {
  return cached(`overview:${JSON.stringify([f.campaignId, f.from?.getTime(), f.to?.getTime(), f.source, f.staffId])}`, 10_000, () => computeOverview(f));
}
