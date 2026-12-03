import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError, createAuthMiddleware } from "better-auth/api";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db/connect";

/**
 * Authentication is handled by better-auth. We run two separate instances so admins and visitors never share
 * a cookie, a user table or a session:
 *
 *  - admin:   /api/admin-auth/*  cookie "pitex-admin"    collections admin_user / admin_session / ...
 *  - visitor: /api/auth/*        cookie "pitex"          collections visitor_user / visitor_session / ...
 *
 * Accounts are only ever created by our own server code (the team page for admins, the register route for visitors),
 * so better-auth's public sign-up endpoint is closed on both.
 */

export const ADMIN_SESSION_SECONDS = 12 * 60 * 60;
export const VISITOR_SESSION_SECONDS = 12 * 60 * 60;

const cost = () => Number(process.env.BCRYPT_COST) || (process.env.NODE_ENV === "production" ? 12 : 10);

/**
 * bcrypt. Admins type a real password, so they get the full cost. Visitors never have a password they know: their
 * account password is a random 48-character value made by the server, so the cheapest cost is as safe as any and keeps
 * registration fast (a full-cost hash takes tens of milliseconds of CPU per visitor, which adds up at an event).
 */
const adminPassword = {
  hash: (p: string) => bcrypt.hash(p, cost()),
  verify: ({ hash, password: p }: { hash: string; password: string }) => bcrypt.compare(p, hash),
};
const visitorPassword = {
  hash: (p: string) => bcrypt.hash(p, 4),
  verify: ({ hash, password: p }: { hash: string; password: string }) => bcrypt.compare(p, hash),
};

/** The live site. Used as the default so production works even if APP_BASE_URL is not set. */
const PRODUCTION_URL = "https://izhinga.travel";

function baseURL() {
  const configured = process.env.BETTER_AUTH_URL || process.env.APP_BASE_URL;
  return (configured || (process.env.NODE_ENV === "production" ? PRODUCTION_URL : "http://localhost:3000")).replace(/\/$/, "");
}

/**
 * Origins better-auth accepts requests from. Besides the public address, the same app is opened on localhost while
 * developing and on Vercel preview addresses; refusing those is what caused "Invalid origin".
 */
function trustedOrigins() {
  const list = new Set<string>([baseURL(), PRODUCTION_URL, "https://www.izhinga.travel"]);
  const vercel = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean);
  for (const host of vercel) list.add(`https://${host}`);
  for (const extra of (process.env.TRUSTED_ORIGINS ?? "").split(",")) if (extra.trim()) list.add(extra.trim().replace(/\/$/, ""));
  if (process.env.NODE_ENV !== "production") for (const port of [3000, 3001, 3002]) list.add(`http://localhost:${port}`);
  return [...list];
}

function secret() {
  const s = process.env.AUTH_SECRET || process.env.BETTER_AUTH_SECRET;
  if (!s || s.length < 16) {
    if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET must be set (at least 16 characters) for sign-in to work.");
    return "dev-only-secret-change-me-0123456789";
  }
  return s;
}

/** Only our own server code may create accounts: refuse the public HTTP sign-up endpoint. */
const closeSignUp = createAuthMiddleware(async (ctx) => {
  if (ctx.path === "/sign-up/email" && ctx.request) {
    throw new APIError("FORBIDDEN", { message: "Sign-up is not available here." });
  }
  // A disabled admin cannot sign in at all.
  if (ctx.path === "/sign-in/email" && typeof ctx.body?.email === "string") {
    const found = await ctx.context.internalAdapter.findUserByEmail(ctx.body.email.toLowerCase());
    if (found && (found.user as { active?: boolean }).active === false) {
      throw new APIError("FORBIDDEN", { message: "This account has been disabled." });
    }
  }
});

async function database() {
  await connectDb();
  const client = mongoose.connection.getClient();
  return mongodbAdapter(client.db(), { client });
}

function build(db: Awaited<ReturnType<typeof database>>, kind: "admin" | "visitor") {
  const admin = kind === "admin";
  return betterAuth({
    appName: "iZhinga PITEX",
    baseURL: baseURL(),
    basePath: admin ? "/api/admin-auth" : "/api/auth",
    secret: secret(),
    trustedOrigins: trustedOrigins(),
    database: db,
    user: {
      modelName: `${kind}_user`,
      additionalFields: admin
        ? {
            role: { type: "string", required: true, defaultValue: "admin", input: false },
            active: { type: "boolean", required: true, defaultValue: true, input: false },
          }
        : {},
    },
    session: {
      modelName: `${kind}_session`,
      expiresIn: admin ? ADMIN_SESSION_SECONDS : VISITOR_SESSION_SECONDS,
      updateAge: 60 * 60,
      // Visitors: trust the signed cookie for a few minutes instead of reading the database on every request.
      ...(admin ? {} : { cookieCache: { enabled: true, maxAge: 5 * 60 } }),
    },
    account: {
      modelName: `${kind}_account`,
      accountLinking: { enabled: true, trustedProviders: ["google"] },
    },
    verification: { modelName: `${kind}_verification` },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: admin ? 200 : 72,
      autoSignIn: !admin,
      password: admin ? adminPassword : visitorPassword,
    },
    // Rate limits are kept in the database so they hold across serverless instances.
    rateLimit: {
      enabled: true,
      storage: "database",
      modelName: `${kind}_rate_limit`,
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 15 * 60, max: 10 },
        "/sign-in/social": { window: 10 * 60, max: 40 },
      },
    },
    advanced: {
      cookiePrefix: admin ? "pitex-admin" : "pitex",
      useSecureCookies: process.env.NODE_ENV === "production",
      ipAddress: { ipAddressHeaders: ["x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"] },
    },
    hooks: { before: closeSignUp },
    ...(admin
      ? {}
      : {
          socialProviders: {
            google: {
              clientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || "",
              // Sign-in uses the Google ID token from the on-page button, so no client secret is exchanged.
              clientSecret: process.env.GOOGLE_CLIENT_SECRET || "unused",
              // Keep real email addresses out of the auth tables: they stay encrypted on the participant, as before.
              mapProfileToUser: async (profile: { email?: string; name?: string }) => {
                const { visitorLoginEmail } = await import("@/lib/auth/visitor-identity");
                return { email: profile.email ? visitorLoginEmail("email", profile.email) : undefined, name: profile.name };
              },
            },
          },
        }),
  });
}

type Instance = ReturnType<typeof build>;
// The cache key carries a signature of the settings that depend on the environment, so changing them (or the code
// that reads them) builds a fresh instance instead of reusing a stale one after a hot reload.
const CACHE_KEY = `__pitexAuth:${trustedOrigins().join(",")}`;
const g = globalThis as unknown as Record<string, Partial<Record<"admin" | "visitor", Promise<Instance>>> | undefined>;
const cache = (g[CACHE_KEY] ??= {});

/** The better-auth instance for admins (created once per server instance). */
export function getAdminAuth() {
  return (cache.admin ??= database().then((db) => build(db, "admin")));
}

/** The better-auth instance for visitors. */
export function getVisitorAuth() {
  return (cache.visitor ??= database().then((db) => build(db, "visitor")));
}
