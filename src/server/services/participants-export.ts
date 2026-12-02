import { formatIst } from "@/lib/client/api";
import { audit, type AuditActor } from "./audit";
import { exportParticipantRows, type ParticipantFilters } from "./admin-participants";
import { REWARD_LABELS } from "./campaign-labels";
import { toCsv, type CsvCell } from "./csv";

const label = (k: string) => REWARD_LABELS.find((r) => r.key === k)?.label ?? k;
const ACTIVITY_LABEL: Record<string, string> = { instagram: "Instagram", facebook: "Facebook", app: "App", rating: "Rating" };
const METHOD_LABEL: Record<string, string> = { phone: "Mobile", email: "Email", google: "Google" };

/**
 * CSV of every participant that matches the filters, with what they won. Contacts are masked unless
 * `includeContact` is set; that needs the admin permission and is written to the audit log.
 */
export async function buildParticipantsExport(f: ParticipantFilters, includeContact: boolean, actor: AuditActor) {
  const header = ["Name", "Contact", "Sign-in method", "Registered (IST)", "Source", "Checked in (IST)", "Activities done", "Activities", "Prize won", "Claim code", "Claim status", "Marketing consent", "Terms version"];
  const rows: CsvCell[][] = [header];
  for await (const { doc, contact, e, activityKeys } of exportParticipantRows(f, includeContact)) {
    const id = String(doc._id);
    const outcome = e.outcomes.get(id);
    const claim = e.claims.get(id);
    rows.push([
      doc.name,
      contact,
      METHOD_LABEL[doc.authMethod ?? "phone"] ?? doc.authMethod ?? "",
      formatIst(doc.registeredAt ? new Date(doc.registeredAt).toISOString() : undefined),
      doc.source ?? "",
      formatIst(doc.eligibleAt ? new Date(doc.eligibleAt).toISOString() : undefined),
      activityKeys.length,
      activityKeys.map((k) => ACTIVITY_LABEL[k] ?? k).sort().join(", "),
      outcome ? label(outcome) : "",
      claim?.displayCode ?? "",
      claim?.status ?? "",
      Boolean(doc.consent?.marketing),
      doc.consent?.termsVersion ?? "",
    ]);
  }
  const count = rows.length - 1;
  await audit({ actor, action: "export.create", entity: "campaign", entityId: f.campaignId, diff: { kind: "participants", rows: count, status: f.status, outcome: f.outcome, claim: f.claim, source: f.source, q: Boolean(f.q) } });
  if (includeContact) await audit({ actor, action: "export.pii", entity: "campaign", entityId: f.campaignId, diff: { kind: "participants", rows: count } });
  const stamp = new Date().toISOString().slice(0, 10);
  return { filename: `pitex-participants-${stamp}.csv`, csv: toCsv(rows), rowCount: count };
}
