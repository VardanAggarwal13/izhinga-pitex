import { z } from "zod";
import { istDayRange } from "@/lib/time";
import { OUTCOMES } from "@/server/models/outcomes";
import { CLAIM_FILTERS, STATUS_FILTERS, type ParticipantFilters } from "@/server/services/admin-participants";

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const blank = (v: unknown) => (v === "" ? undefined : v);

/** The filter query string shared by the participants page, its list API and the CSV export. */
export const participantQuery = z.object({
  q: z.preprocess(blank, z.string().trim().max(80).optional()),
  status: z.preprocess(blank, z.enum(STATUS_FILTERS).optional()),
  outcome: z.preprocess(blank, z.enum(OUTCOMES).optional()),
  claim: z.preprocess(blank, z.enum(CLAIM_FILTERS).optional()),
  source: z.preprocess(blank, z.string().trim().max(40).optional()),
  from: z.preprocess(blank, ymd.optional()),
  to: z.preprocess(blank, ymd.optional()),
});

export type ParticipantQuery = z.infer<typeof participantQuery>;

/** Parse untrusted query values into filters. Bad values are ignored (the page) or rejected (the APIs) by the caller. */
export function toFilters(campaignId: string, q: ParticipantQuery): ParticipantFilters {
  const range = q.from || q.to ? istDayRange(q.from ?? q.to!, q.to ?? q.from!) : {};
  return { campaignId, q: q.q, status: q.status, outcome: q.outcome, claim: q.claim, source: q.source, ...range };
}
