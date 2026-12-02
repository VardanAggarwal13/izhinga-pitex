import { handle, ok } from "@/lib/http";
import { connectDb } from "@/lib/db/connect";
import { getPublicCampaign } from "@/server/services/campaign";

export const runtime = "nodejs";

export const GET = handle(async (requestId, _req: Request, ctx: { params: Promise<{ slug: string }> }) => {
  await connectDb();
  const { slug } = await ctx.params;
  // Public and the same for everyone: let the CDN serve it for a short while instead of hitting the database each time.
  return ok(await getPublicCampaign(slug), requestId, { headers: { "cache-control": "public, s-maxage=30, stale-while-revalidate=120" } });
});
