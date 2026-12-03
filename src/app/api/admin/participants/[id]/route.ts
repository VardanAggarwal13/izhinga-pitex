import { adminRoute } from "@/lib/auth/admin-route";
import { getParticipantDetail } from "@/server/services/admin-participants";

export const runtime = "nodejs";

/** Everything about one participant. The contact (mobile number and email) is always shown in full. */
export const GET = adminRoute<{ id: string }>(async ({ params }) => getParticipantDetail(params.id));
