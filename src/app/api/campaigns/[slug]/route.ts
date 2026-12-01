import { handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { getPublicCampaign } from "@/server/services/campaign";

export const runtime = "nodejs";

export const GET = handle(async (requestId, _req: Request, ctx: { params: Promise<{ slug: string }> }) => {
  await connectDb();
  const { slug } = await ctx.params;
  return ok(await getPublicCampaign(slug), requestId);
});
