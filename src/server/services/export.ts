import { fullContact, maskedContact } from "./contact";
import { formatIst } from "@/lib/client/api";
import { Claim, Participant, Spin } from "@/server/models";
import { audit, type AuditActor } from "./audit";
import { REWARD_LABELS } from "./campaign-labels";
import { toCsv, type CsvCell } from "./csv";
import { resolveFilters, type OverviewFilter } from "./metrics";

export type ExportKind = "participants" | "spins" | "claims";
export type ExportInput = OverviewFilter & { kind: ExportKind; includePii?: boolean };

const label = (k: string) => REWARD_LABELS.find((r) => r.key === k)?.label ?? k;
const MAX_ROWS = 50_000;

/**
 * CSV export using exactly the same filters as the dashboard. Phone numbers are masked unless
 * includePii is set (admin only; audited). The route enforces who may call this.
 */
export async function buildExport(input: ExportInput, actor: AuditActor): Promise<{ filename: string; csv: string; rowCount: number }> {
  const f = await resolveFilters(input);
  const phone = (d: { encryptedPhone?: string | null; encryptedEmail?: string | null }) => (input.includePii ? fullContact(d) : maskedContact(d));
  let header: string[];
  let rows: CsvCell[][];

  if (input.kind === "participants") {
    const docs = await Participant.find(f.participantMatch).sort({ registeredAt: 1 }).limit(MAX_ROWS);
    header = ["Name", "Mobile or email", "Registered (IST)", "Source", "Checked in (IST)", "Marketing consent", "Terms version"];
    rows = docs.map((d) => [
      d.name,
      phone(d),
      formatIst(d.registeredAt?.toISOString()),
      d.source ?? "",
      formatIst(d.eligibleAt?.toISOString()),
      Boolean(d.consent?.marketing),
      d.consent?.termsVersion ?? "",
    ]);
  } else if (input.kind === "spins") {
    const spins = await Spin.find(f.spinMatch).sort({ createdAt: 1 }).limit(MAX_ROWS);
    const people = new Map((await Participant.find({ _id: { $in: spins.map((s) => s.participantId) } })).map((p) => [String(p._id), p]));
    header = ["When (IST)", "Participant", "Mobile or email", "Spin", "Outcome"];
    rows = spins.map((s) => {
      const p = people.get(String(s.participantId));
      return [formatIst(s.createdAt.toISOString()), p?.name ?? "", p ? phone(p) : "", s.attempt === 1 ? "First" : "Bonus", label(s.outcome)];
    });
  } else {
    const claims = await Claim.find(f.claimMatch).sort({ createdAt: 1 }).limit(MAX_ROWS);
    header = ["Code", "Reward", "Status", "Issued (IST)", "Claimed (IST)", "Expires (IST)"];
    rows = claims.map((c) => [
      c.displayCode,
      label(c.type),
      c.status,
      formatIst(c.createdAt.toISOString()),
      formatIst(c.claimedAt?.toISOString()),
      formatIst(c.expiresAt?.toISOString()),
    ]);
  }

  await audit({
    actor,
    action: "export.create",
    entity: "campaign",
    entityId: input.campaignId,
    diff: { kind: input.kind, rows: rows.length, from: input.from?.toISOString(), to: input.to?.toISOString(), source: input.source, staff: Boolean(input.staffId) },
  });
  if (input.includePii) {
    await audit({ actor, action: "export.pii", entity: "campaign", entityId: input.campaignId, diff: { kind: input.kind, rows: rows.length } });
  }

  const stamp = new Date().toISOString().slice(0, 10);
  return { filename: `pitex-${input.kind}-${stamp}.csv`, csv: toCsv([header, ...rows]), rowCount: rows.length };
}
