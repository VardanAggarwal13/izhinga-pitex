import { NextResponse, type NextRequest } from "next/server";
import { connectDb } from "@/lib/db/connect";
import { newToken } from "@/lib/crypto/tokens";
import { appStoreUrl, APP_STORE_FALLBACK, cleanSource, deviceOf, findCampaignBySlug, isBot, recordAppClick } from "@/server/services/app-link";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOKIE = "pitex_go";
const SLUG = process.env.NEXT_PUBLIC_DEFAULT_CAMPAIGN_SLUG || "pitex";

/**
 * The trackable app link: https://izhinga.travel/go/app?s=<name>
 * Sends the person straight to the iZhinga app on Google Play and counts the visit (shown under App install in the admin).
 * Counting never blocks the redirect for long and never makes it fail.
 */
export async function GET(req: NextRequest) {
  const ua = req.headers.get("user-agent");
  const source = cleanSource(req.nextUrl.searchParams.get("s"));
  const existing = req.cookies.get(COOKIE)?.value;
  const visitor = existing ?? newToken(16);

  let target = APP_STORE_FALLBACK;
  try {
    await connectDb();
    const campaign = await findCampaignBySlug(SLUG);
    target = await appStoreUrl(campaign);
    if (campaign && !isBot(ua)) {
      const device = deviceOf(ua);
      // Counted before redirecting (a serverless function may stop right after the redirect), but never for longer than 1.5 seconds.
      await Promise.race([recordAppClick({ campaignId: campaign._id, source, visitor, device }).catch(() => undefined), new Promise((r) => setTimeout(r, 1500))]);
    }
  } catch {
    /* the database is unreachable: still send the person to the app */
  }

  const res = NextResponse.redirect(target, 302);
  res.headers.set("Cache-Control", "no-store");
  if (!existing) res.cookies.set(COOKIE, visitor, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 365 * 86_400 });
  return res;
}

/** Link checkers send HEAD: answer with the redirect but do not count it. */
export async function HEAD() {
  const res = NextResponse.redirect(APP_STORE_FALLBACK, 302);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
