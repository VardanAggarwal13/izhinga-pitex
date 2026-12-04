# iZhinga PITEX campaign system

QR-driven spin-and-win campaign for the PITEX Amritsar stall: a mobile customer flow and an admin dashboard, in one Next.js app. 

## What is in the box

| Area | Routes | Notes |
|---|---|---|
| Customer | `/c/[slug]`, `/register`, `/activities`, `/spin`, `/reward` | Register with a name, mobile number and email (no password), or continue with Google; two activities (Instagram follow and app download); server-assigned spin; reward result |
| Admin | `/admin`, `/participants`, `/claims`, `/activities`, `/rewards`, `/campaigns`, `/team`, `/reports`, `/audit`, `/settings` | Dashboard, reward percentages, Lucky Draw winners, go-live gate, team, CSV exports, audit trail |
| API | `/api/...` | `{data, requestId}` envelope, Zod validation, origin check on mutations |

Key guarantees built into the server: exact 20-spin batches (3/3/5/5/4 by default, changeable from the admin Rewards page), one entry per registered mobile number or email, 100 concurrent requests make one spin, and a Lucky Draw winner is confirmed by the team from the admin dashboard.

## Run it locally

```bash
npm install
cp .env.example .env.local      # then fill the values (see below); MONGODB_URI must point to a MongoDB replica set (for example a free Atlas cluster)
npm run dev                     # http://localhost:3000
```

Create the first admin with `npm run seed:admin` or `npx tsx scripts/create-admin.ts <email> <password> [name]`, then sign in at `/admin`.

Checks: `npm run typecheck`, `npm run lint`, `npm run build`.

## Environment variables

Set these in `.env.local` locally and in your host's settings in production. Never commit real values; none may start with `NEXT_PUBLIC_` except the public Google client ID and the default campaign name.

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | Atlas connection string. Must be a replica set (Atlas is) because spins use transactions |
| `APP_BASE_URL` | Public https address (`https://izhinga.travel`). Also the address sign-in accepts requests from |
| `AUTH_SECRET` | 32+ random characters. Signs admin and visitor sessions (better-auth). Required in production; changing it signs everyone out |
| `NEXT_PUBLIC_DEFAULT_CAMPAIGN_SLUG` | Optional, default `pitex`. That campaign is served at clean addresses (`/`, `/register`, `/spin` ...) and old `/c/pitex/...` links redirect there. Other campaigns keep `/c/<slug>/...`. Changing it needs a rebuild |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth **Web** client ID. Public by design, so the `NEXT_PUBLIC_` prefix is correct here. Turns on "Continue with Google"; without it the button is hidden in production |
| `PHONE_ENCRYPTION_KEY` | 64 hex characters (32 bytes). Encrypts stored phone numbers |
| `PHONE_HMAC_KEY` | 16+ characters. Hash used to find a phone without storing it in clear |
| `CLAIM_TOKEN_SECRET` | 16+ characters. Signs and hashes claim tokens |
| `OUTBOX_SECRET` | 16+ characters. Protects `/api/internal/outbox` |
| `INTEGRATIONS_MODE` | Leave unset in production |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Used once by `npm run seed:admin` |
| `TRUSTED_ORIGINS` | Optional. Extra addresses (comma separated) allowed to call the sign-in API |

Create an admin: `npx tsx scripts/create-admin.ts <email> <password> [name] [--env=.env.production.local]`. Reward percentages are changed from the admin Rewards page.

Generate keys with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. **Back them up:** losing `PHONE_ENCRYPTION_KEY` makes stored phone numbers unreadable.

## Go live checklist

1. In MongoDB Atlas, create a user with read/write on a new `pitex` database only; allow your host's IPs.
2. Put the env vars above into the host (for example Vercel), with `NODE_ENV=production`.
3. `npm run seed:admin` once (creates the first admin and a **draft** campaign).
4. Sign in at `/admin`, then fill in everything under Campaigns, Rewards and Settings. **Go live** stays disabled until the readiness list is complete.
5. Schedule `GET /api/internal/outbox` every minute with header `Authorization: Bearer <OUTBOX_SECRET>` (Vercel Cron on a paid plan, or any external scheduler).
6. Test a full run on real Android and iPhone over a poor network, then print the QR codes from the Campaigns page.

## Not built yet (decisions or work still open)

- **Google sign-in setup.** In Google Cloud Console create an OAuth client of type *Web application* and add your site address (and `http://localhost:3000` for testing) under *Authorized JavaScript origins*. Put its client ID in `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
- **No code is sent and there is no password, so email and mobile sign-ups are NOT verified.** A person registers with a name, a mobile number and an email; anyone who types the same contact is signed in to that person's entry, and one person can register more than once with different contacts. Google sign-in is verified by Google. Keep this in mind for prize fairness; admins can spot duplicates on the Participants page.
- **iZ Coins crediting.** The team credits the 100 and 300 iZ Coins rewards by hand from the Reports CSV. There is no automatic link to the iZhinga app yet. See `src/server/integrations/`.
- **Bonus (Try Again) spins.** Disabled by design until the business approves their rules. The landing page copy says "Your next spin could be lucky!", which is not true until this is built.
- **Privacy workflows:** withdrawal and deletion requests, and the retention job (Spec §11). The data model has the fields; the admin tooling does not exist yet.
- **CAPTCHA** on registration and sign-in (add if abuse appears), password reset, and **nonce-based CSP** (the current policy allows inline scripts, which Next.js needs without a nonce).
- **Automated tests** (unit, integration and browser end-to-end) and a **peak-traffic load test** on staging.
- **Legal:** terms, privacy notice and eligibility rules must be approved and linked before launch.

