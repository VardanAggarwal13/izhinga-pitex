import { assertSameOrigin, handle, ok, rateLimit } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { requireParticipant } from "@/lib/auth/participant";
import { performSpin } from "@/server/services/spin";
import { spinRequestSchema } from "@/server/services/spin-schema";

export const runtime = "nodejs";

export const POST = handle(async (requestId, req: Request) => {
  assertSameOrigin(req);
  await connectDb();
  const session = await requireParticipant();
  rateLimit(`spin:${session.participantId}`, 20, 60_000);

  // Strict schema: an outcome or allocation percentage sent by the client is rejected (400).
  const body = spinRequestSchema.parse(await req.json());
  const result = await performSpin({
    participantId: session.participantId,
    campaignId: session.campaignId,
    attempt: body.attempt,
    idempotencyKey: body.idempotencyKey,
  });
  return ok(result, requestId);
});
