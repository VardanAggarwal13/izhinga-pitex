import { assertSameOrigin, handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { requireParticipant } from "@/lib/auth/participant";
import { selfCheckIn } from "@/server/services/activity";

export const runtime = "nodejs";

/** Participant self check-in. Only works when an admin enabled free_checkin mode for the campaign. */
export const POST = handle(async (requestId, req: Request) => {
  assertSameOrigin(req);
  await connectDb();
  const session = await requireParticipant();
  await selfCheckIn(session.participantId, session.campaignId);
  return ok({ eligible: true }, requestId);
});
