import { adminRoute } from "@/lib/auth/admin-route";
import { getParticipantFull } from "@/server/services/admin-participants";

export const runtime = "nodejs";

/** Unmasked details. Admin only (permission participants.view_full) and always audited. */
export const GET = adminRoute<{ id: string }>(async ({ actor, params }) => getParticipantFull(params.id, actor));
