import { handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { requireParticipant } from "@/lib/auth/participant";
import { getParticipantState } from "@/server/services/participant";

export const runtime = "nodejs";

export const GET = handle(async (requestId) => {
  await connectDb();
  const session = await requireParticipant();
  return ok(await getParticipantState(session.participantId), requestId);
});
