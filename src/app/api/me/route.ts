import { AppError, handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { requireParticipant } from "@/lib/auth/participant";
import { getParticipantState } from "@/server/services/participant";

export const runtime = "nodejs";

/**
 * The signed-in participant's state. `?soft=1` is for screens that only want to know whether someone is already
 * signed in (the register page): it answers 200 with null instead of a 401, so first-time visitors do not trigger
 * a failed request.
 */
export const GET = handle(async (requestId, req: Request) => {
  await connectDb();
  const soft = new URL(req.url).searchParams.get("soft") === "1";
  try {
    const session = await requireParticipant();
    return ok(await getParticipantState(session.participantId), requestId);
  } catch (e) {
    if (soft && e instanceof AppError && e.status === 401) return ok(null, requestId);
    throw e;
  }
});
