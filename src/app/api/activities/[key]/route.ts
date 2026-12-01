import { AppError, assertSameOrigin, handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { requireParticipant } from "@/lib/auth/participant";
import { recordActivity } from "@/server/services/activity";
import { ACTIVITY_KEYS, activityRequestSchema, type ActivityKey } from "@/server/services/activity-schema";

export const runtime = "nodejs";

export const POST = handle(async (requestId, req: Request, ctx: { params: Promise<{ key: string }> }) => {
  assertSameOrigin(req);
  await connectDb();
  const session = await requireParticipant();
  const { key } = await ctx.params;
  if (!ACTIVITY_KEYS.includes(key as ActivityKey)) throw new AppError("NOT_FOUND", "Unknown activity.", 404);
  const { status } = activityRequestSchema.parse(await req.json());
  await recordActivity(session.participantId, key as ActivityKey, status);
  return ok({ recorded: true }, requestId);
});
