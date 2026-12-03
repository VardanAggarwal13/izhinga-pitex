import { z } from "zod";
import { adminRoute } from "@/lib/auth/admin-route";
import { setLuckyWinner } from "@/server/services/claim-winner";

export const runtime = "nodejs";

const body = z.object({ winner: z.boolean() });

/** Confirm (winner: true) or un-confirm (winner: false) a Lucky Draw winner. */
export const POST = adminRoute<{ id: string }>(async ({ req, actor, params }) => {
  const { winner } = body.parse(await req.json());
  return setLuckyWinner(params.id, winner, actor);
});
