import { headers } from "next/headers";
import { AppError, handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { getSession } from "@/server/services/auth/session";
import { authenticateStaff } from "@/server/services/auth/staff";
import { getReward, type RewardActor } from "@/server/services/claims";

export const runtime = "nodejs";

/** A reward can be read by its owner (participant session) or by an admin. */
export const GET = handle(async (requestId, _req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await connectDb();
  const { id } = await ctx.params;
  const hdrs = await headers();

  let actor: RewardActor | null = null;
  const participant = await getSession(hdrs);
  if (participant) actor = { kind: "participant", participantId: participant.participantId };
  else {
    const staff = await authenticateStaff(hdrs, ["admin"]).catch(() => null);
    if (staff) actor = { kind: "staff", staffId: staff.staffId, campaignIds: staff.campaignIds };
  }
  if (!actor) throw new AppError("UNAUTHENTICATED", "Please sign in.", 401);
  return ok(await getReward(id, actor), requestId);
});
