import { adminRoute } from "@/lib/auth/admin-route";
import { getParticipantDetail } from "@/server/services/admin-participants";

export const runtime = "nodejs";

/** Everything about one participant. The contact is masked unless ?reveal=1, which is recorded in the audit log. */
export const GET = adminRoute<{ id: string }>(async ({ req, actor, params }) =>
  getParticipantDetail(params.id, new URL(req.url).searchParams.get("reveal") === "1", actor),
);
