# iZhinga PITEX Campaign System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the full PITEX stall-campaign platform (customer flow, staff console, admin dashboard, API, allocation engine) as one Next.js app in `D:\vardan\izhinga-pitex`.

**Architecture:** One Next.js App Router app. Route groups `(public)`, `(staff)`, `(admin)` plus `src/app/api`. All business logic lives in `src/server/services` (server-only), data access in `src/server/models`/`repositories`; route handlers and server components are thin and call services. Allocation and claims run in MongoDB transactions.

**Tech Stack:** Next.js (latest stable; read `node_modules/next/dist/docs/` first, the repo's AGENTS.md warns of breaking changes), TypeScript strict, Mongoose, Tailwind + shadcn/ui, Zod, React Hook Form, Recharts, Motion, Lucide, Vitest + mongodb-memory-server (replica set) for tests, `otplib` for staff TOTP, `bcryptjs` or `argon2` for passwords.

**Spec:** `docs/superpowers/specs/2026-11-28-pitex-campaign-system-design.md`, which defers to `iZhinga_PITEX_Development_Package/iZhinga_PITEX_Build_Spec.md` (sections cited below as "Spec §N").

## Global Constraints

- Five first-spin outcomes, batch of 20: `MILES x4, RETRY x3, GIFT x6, COUPON x6, LUCKY x1` (Spec §5). Shuffle with Node `crypto.randomInt` Fisher-Yates, server only. Never expose future outcomes.
- One first spin per verified phone per campaign. Unique indexes `(campaignId, participantId, attempt)` and `(campaignId, configVersion, sequence)`; spins also unique `(batchId, slot)`.
- Never accept outcome or percentage from the client. No staff override of outcomes. On stock exhaustion pause the campaign; never skip or swap outcomes.
- Try Again bonus spins disabled by default (pending business approval). Campaign starts `draft`; cannot go `live` until required settings are filled.
- API envelope `{data, requestId}` or `{error:{code,message},requestId}`; Zod validation; statuses 400/401/403/409/429/503. Session cookie HttpOnly/Secure/SameSite=Lax; CSRF protection on mutations.
- Money in integer paise (₹300 = 30000). Timestamps UTC in DB, IST in UI; date filters use IST boundaries converted to UTC.
- Phone: HMAC lookup (`PHONE_HMAC_KEY`) plus AES-GCM encrypted copy (`PHONE_ENCRYPTION_KEY`); never log phone or OTP; mask phones in admin lists (`******1234`).
- Secrets only in `.env.local`; `.env.example` has placeholders; nothing secret in `NEXT_PUBLIC_*`; never commit `.env.local`.
- Brand tokens: `#1199FF`, `#1587F6`, `#25314C`, `#CA0859`, background `#F5F8FC`; 44px min touch targets; reduced-motion respected; CSV cells starting with `= + - @` neutralised.
- Social/rating activity never affects eligibility and is never labelled "verified" from a click.
- Mockup `iZhinga_PITEX_UI.html` is a visual guide only; all copy there is mock data.

## Review Focus

- Phone typed as `+91 98765-43210`, `09876543210` or with spaces: must normalise to one 10-digit Indian mobile and map to the same participant (tests in Task 5).
- Double-tap on "Spin" and two tabs: one spin, same result returned (Task 6).
- Reload after the wheel animation or after a crash post-commit: same stored result (Task 6).
- Campaign outside start/end window or paused while a spin request is in flight: no spin, clear 409 (Task 6).
- Expired/reused OTP, expired session, and cross-campaign session use: rejected (Task 5).
- Staff scanning a claim token twice or after expiry: exactly one fulfilment, clear message (Task 8).
- Admin CSV export containing names like `=HYPERLINK(...)`: neutralised (Task 13).
- Empty states: dashboard with zero participants must render without NaN or division by zero (Task 11).

---

### Task 1: Scaffold, tooling and brand tokens

**Files:**
- Create: whole Next.js app at repo root (`package.json`, `tsconfig.json`, `next.config.ts`, `src/app/layout.tsx`, `src/app/globals.css`), `.env.example`, `.gitignore` additions, `vitest.config.ts`, `tests/unit/smoke.test.ts`
- Do not touch: `iZhinga_PITEX_Development_Package/`

**Interfaces:**
- Produces: path alias `@/*` to `src/*`; npm scripts `dev`, `build`, `lint`, `typecheck`, `test`; CSS variables `--brand`, `--brand-vibrant`, `--ink`, `--accent`, `--bg`.

- [ ] **Step 1:** `git init` if needed. Scaffold with `npx create-next-app@latest` (TypeScript, Tailwind, App Router, `src/` dir, ESLint, alias `@/*`) into the repo root; keep `docs/` and the package folder. Read the Next.js docs in `node_modules/next/dist/docs/` for anything unfamiliar.
- [ ] **Step 2:** Install: `mongoose zod react-hook-form @hookform/resolvers recharts motion lucide-react otplib bcryptjs`; dev: `vitest mongodb-memory-server @types/bcryptjs`. Init shadcn/ui and add `button input label card table badge dialog sonner tabs select checkbox skeleton`.
- [ ] **Step 3:** Write `tests/unit/smoke.test.ts` asserting `1+1===2`; run `npm test` and see it pass. Add `.env.example` with all keys from Spec §9 (placeholder values only), plus `OTP_PROVIDER=dev`.
- [ ] **Step 4:** Put brand tokens in `globals.css` and Tailwind theme; plain text wordmark "iZhinga" with magenta Z in `src/components/ui/Wordmark.tsx`. Run `npm run build` and `npm run typecheck`; both pass.
- [ ] **Step 5:** Commit `chore: scaffold pitex app`.

### Task 2: Database connection and models

**Files:**
- Create: `src/lib/db/connect.ts`, `src/server/models/*.ts` (one file per collection in Spec §6: campaign, participant, session, otpChallenge, event, activityLog, rewardConfig, rewardBatch, spin, claim, inventory, coupon, staffUser, auditLog, outbox), `src/server/models/index.ts`
- Test: `tests/integration/models.test.ts`, `tests/helpers/mongo.ts` (starts `MongoMemoryReplSet`)

**Interfaces:**
- Produces: `connectDb(): Promise<typeof mongoose>` (cached across hot reloads, reads `MONGODB_URI`); `startTestDb()`/`stopTestDb()` helpers; exported Mongoose models named `Campaign, Participant, Session, OtpChallenge, EventLog, ActivityLog, RewardConfig, RewardBatch, Spin, Claim, Inventory, Coupon, StaffUser, AuditLog, Outbox`; `OUTCOMES = ["MILES","RETRY","GIFT","COUPON","LUCKY"] as const`.

- [ ] **Step 1:** Test `duplicate (campaignId, phoneHash) participant is rejected`, `duplicate (campaignId, participantId, attempt) spin is rejected`, `duplicate (batchId, slot) spin is rejected`, `session TTL index exists`. Run, see FAIL.
- [ ] **Step 2:** Implement models with the fields and unique/TTL indexes listed in Spec §6; call `syncIndexes` in the test helper. Enum states validated in schema. Run tests, PASS.
- [ ] **Step 3:** Commit `feat: mongo models and indexes`.

### Task 3: Crypto and validation library

**Files:**
- Create: `src/lib/crypto/phone.ts`, `src/lib/crypto/tokens.ts`, `src/lib/validation/phone.ts`, `src/lib/env.ts`
- Test: `tests/unit/crypto.test.ts`, `tests/unit/phone.test.ts`

**Interfaces:**
- Produces: `normalizeIndianMobile(input: string): string | null` (returns 10-digit string); `phoneHash(p: string): string` (HMAC-SHA256 hex); `encryptPhone(p: string): string` / `decryptPhone(c: string): string` (AES-256-GCM); `maskPhone(p: string): string` → `"******1234"`; `newToken(bytes=32): string`; `hashToken(t: string): string`; `getEnv()` with Zod-validated required vars.

- [ ] **Step 1:** Tests: `+91 98765-43210`, `09876543210`, `9876543210` all normalise to `"9876543210"`; `12345` and `5876543210` (not 6-9 start) return `null`; encrypt/decrypt round-trips; two encryptions of same phone differ; `phoneHash` stable; `hashToken` differs from token. Run, FAIL.
- [ ] **Step 2:** Implement per signatures. Run, PASS. Commit `feat: crypto and phone validation`.

### Task 4: Allocation engine (pure)

**Files:**
- Create: `src/server/services/allocation/batch.ts`
- Test: `tests/unit/allocation.test.ts`

**Interfaces:**
- Produces: `BATCH_SIZE = 20`; `BATCH_COMPOSITION: Record<Outcome, number>` = `{MILES:4,RETRY:3,GIFT:6,COUPON:6,LUCKY:1}`; `generateBatch(rand?: (maxExclusive:number)=>number): Outcome[]` (default `crypto.randomInt`).

- [ ] **Step 1:** Tests: every batch has exactly the composition above (run 1000 times); 100 batches (2000 spins) give counts 400/300/600/600/100 per outcome in order MILES/RETRY/GIFT/COUPON/LUCKY; with a fixed injected `rand`, output is deterministic; two default batches differ at least once across 50 runs. Run, FAIL.
- [ ] **Step 2:** Implement Fisher-Yates over the composition. Run, PASS. Commit `feat: allocation batch generator`.

### Task 5: OTP and participant sessions

**Files:**
- Create: `src/server/integrations/otp/provider.ts` (interface plus `devProvider`), `src/server/services/auth/otp.ts`, `src/server/services/auth/session.ts`, `src/app/api/auth/otp/request/route.ts`, `src/app/api/auth/otp/verify/route.ts`, `src/app/api/me/route.ts`, `src/lib/http.ts` (envelope, requestId, error mapping, rate limit helper)
- Test: `tests/integration/otp.test.ts`

**Interfaces:**
- Consumes: models (Task 2), crypto (Task 3).
- Produces: `requestOtp(slug: string, phone: string, ip: string): Promise<{challengeId: string}>` (generic response even for unknown campaign or phone); `verifyOtp(input: {challengeId; code; name; termsConsent: true; marketingConsent?: boolean}): Promise<{participantId: string; sessionToken: string}>`; `getSession(token: string): Promise<{participantId; campaignId} | null>`; `OtpProvider = { send(phone: string, code: string): Promise<void> }`; `ok(data)`/`fail(code, message, status)` response helpers.

- [ ] **Step 1:** Tests: wrong code increments attempts and fails; 5th wrong attempt locks challenge; expired code (advance clock) fails; resend within 30 s is throttled (429); correct code creates participant and session; same phone verifying again resumes the same participant; session of campaign A is rejected on campaign B; `+91 98765 43210` and `9876543210` map to one participant; OTP never appears in any console output (spy). Run, FAIL.
- [ ] **Step 2:** Implement. Dev provider accepts fixed code `123456` only when `OTP_PROVIDER=dev` and `NODE_ENV!=="production"`. Codes are stored hashed with 5-minute expiry. Session cookie HttpOnly/Secure/SameSite=Lax, 12 h, TTL index. Run, PASS. Commit `feat: otp auth and participant sessions`.

### Task 6: Spin service (transactional)

**Files:**
- Create: `src/server/services/spin.ts`, `src/app/api/spins/route.ts`
- Test: `tests/integration/spin.test.ts`

**Interfaces:**
- Consumes: `generateBatch` (Task 4), models, session (Task 5).
- Produces: `performSpin(input: {participantId: string; campaignId: string; attempt: 1 | 2; idempotencyKey: string}): Promise<{spinId: string; outcome: Outcome; claimId: string | null; replay: boolean}>`; errors `CAMPAIGN_NOT_LIVE`, `NOT_ELIGIBLE`, `ALREADY_SPUN` (returns existing result instead), `OUT_OF_STOCK` (also pauses campaign), `BONUS_DISABLED`.

- [ ] **Step 1:** Tests (against in-memory replica set): 20 participants spin → exactly one full batch composition; 2000 participants → 400/300/600/600/100; 100 concurrent `performSpin` for the same participant → one spin, one claim, all calls return the same spinId; 20 participants concurrently → no shared slots and batch pointer consistent; paused/ended/before-start campaign → `CAMPAIGN_NOT_LIVE`; participant not eligible → `NOT_ELIGIBLE`; GIFT with zero stock → transaction aborts, campaign paused, no slot consumed, no later outcome skipped; simulated commit-unknown-result retry returns existing spin; outcome RETRY creates no claim; attempt 2 with bonus disabled → `BONUS_DISABLED`; client-supplied `outcome` field is ignored by the route (400 or stripped). Run, FAIL.
- [ ] **Step 2:** Implement per Spec §5 pseudocode: re-read authoritative state inside `withTransaction`; return existing spin if present; find/create batch by unique `(campaignId, configVersion, sequence)`; advance cursor with compare-and-set; reserve inventory for GIFT/LUCKY; create spin, claim (opaque token stored as hash, expiry from config) and outbox event; bounded retry with backoff for transient errors; first spin locks `RewardConfig` version. Route validates with Zod and requires session cookie + idempotency key. Run, PASS. Commit `feat: transactional spin service`.

### Task 7: Public campaign API, events, activities, check-in

**Files:**
- Create: `src/app/api/campaigns/[slug]/route.ts`, `src/app/api/events/route.ts`, `src/app/api/activities/[key]/route.ts`, `src/app/api/staff/check-in/route.ts`, `src/server/services/campaign.ts`, `src/server/services/activity.ts`, `src/server/services/eligibility.ts`
- Test: `tests/integration/activity.test.ts`

**Interfaces:**
- Produces: `getPublicCampaign(slug): Promise<PublicCampaignDTO>` (no outcomes, no weights beyond display list); `recordEvent(input: {slug; anonymousSession; type: "scan"|"view"|...; source: string})` with allowlisted sources; `recordActivity(participantId, key: "instagram"|"facebook"|"app"|"rating", status: "clicked"|"self_reported")`; `confirmCheckIn(participantId, staffId)` sets `eligibleAt`; `isEligible(participantId): Promise<boolean>`.

- [ ] **Step 1:** Tests: clicking all four activities leaves `isEligible` false; `verified` status cannot be set via the public activity route; staff check-in makes eligible; with campaign `eligibilityMode="free_checkin"` participant can self check in; unknown `src` is stored as `other`; events rate limited (429 after threshold). Run, FAIL. Implement. Run, PASS.
- [ ] **Step 2:** Commit `feat: campaign, events, activities, eligibility`.

### Task 8: Claims and redemption

**Files:**
- Create: `src/server/services/claims.ts`, `src/app/api/rewards/[id]/route.ts`, `src/app/api/staff/claims/redeem/route.ts`
- Test: `tests/integration/claims.test.ts`

**Interfaces:**
- Produces: `redeemClaim(input: {token: string; staffId: string; campaignId: string}): Promise<{status: "redeemed"|"already_claimed"; claimId: string}>`; errors `INVALID_TOKEN`, `EXPIRED`, `NOT_CLAIMABLE`; `getReward(rewardId, actor): Promise<RewardDTO>` (owner or authorised staff only).

- [ ] **Step 1:** Tests: two staff redeem same token concurrently → exactly one `redeemed`, one `already_claimed`, inventory `reserved→fulfilled` moves once; expired token → `EXPIRED`; unknown token → `INVALID_TOKEN`; staff scoped to campaign A cannot redeem campaign B; audit log entry written; another participant cannot read my reward. Run, FAIL. Implement with atomic `findOneAndUpdate` on status. Run, PASS.
- [ ] **Step 2:** Commit `feat: claim redemption`.

### Task 9: Staff and admin authentication, RBAC, seed

**Files:**
- Create: `src/lib/auth/staff-session.ts`, `src/lib/permissions/index.ts`, `src/app/api/staff/login/route.ts`, `src/app/api/staff/mfa/route.ts`, `src/middleware.ts` (or the framework's current equivalent; check docs), `scripts/seed-admin.ts`
- Test: `tests/integration/staff-auth.test.ts`

**Interfaces:**
- Produces: `loginStaff(email, password, totp?): Promise<{token}>`; `requireRole(req, roles: ("admin"|"staff")[]): Promise<StaffContext>`; `can(ctx, action: "weights.edit"|"export.pii"|"team.manage"|"claims.redeem"|...): boolean`; `npm run seed:admin` creates the first admin from env vars, MFA enrolment on first login.

- [ ] **Step 1:** Tests: wrong password → 401 with generic message; login without TOTP when MFA enrolled → 401; disabled account → 403; staff cannot call admin routes (403); staff cannot change weights or export unrestricted PII; staff session expires; failed logins throttled. Run, FAIL. Implement. Run, PASS.
- [ ] **Step 2:** Commit `feat: staff auth rbac`.

### Task 10: Customer UI

**Files:**
- Create: `src/app/(public)/c/[slug]/{page,register,activities,spin,reward}/page.tsx`, `src/components/customer/{Wheel,StepBar,ActivityList,RewardCard}.tsx`, `src/components/customer/*.test.tsx` where logic exists
- Modify: none

**Interfaces:**
- Consumes: APIs from Tasks 5-8.
- Produces: pages exactly per Spec §3 customer routes; `Wheel` animates to the server-returned `outcome` and announces it via `aria-live`.

- [ ] **Step 1:** Port layout, copy and visual style from `iZhinga_PITEX_UI.html` customer screens (mobile-first, max width 440, 44 px targets), replacing mock logic with API calls. Wheel result never computed client-side; reload resumes state from `/api/me`.
- [ ] **Step 2:** Handle states per Spec §4: offline, expired session, invalid OTP, already played, paused campaign, out of stock, failed spin retry (same idempotency key). Add reduced-motion path.
- [ ] **Step 3:** Run dev server with `OTP_PROVIDER=dev` and local Mongo; open the flow at 360 px width; walk QR landing → register → activities → check-in → spin → reward; confirm reload keeps the result. Commit `feat: customer flow`.

### Task 11: Admin dashboard and metrics

**Files:**
- Create: `src/server/services/metrics.ts`, `src/app/(admin)/admin/{layout,page}.tsx`, `src/components/admin/{Sidebar,KpiCard,FunnelChart,RewardDistribution,TrendChart,LastUpdated}.tsx`
- Test: `tests/integration/metrics.test.ts`

**Interfaces:**
- Produces: `getOverview(filter: {campaignId; from?: Date; to?: Date; source?: string; staffId?: string}): Promise<OverviewDTO>` with scans vs distinct sessions, registrations, eligible, first spins, bonus spins, claim rate, per-outcome actual vs target vs deviation, stock available/reserved/fulfilled, daily series. IST day boundaries.

- [ ] **Step 1:** Tests: zero data returns zeros (no NaN); 20 spins show exact target and zero deviation; partial batch shows non-zero deviation; IST midnight boundary assigns events to the correct day; source/staff filters change all metrics consistently; claim rate = fulfilled / issued claimable. Run, FAIL. Implement. Run, PASS.
- [ ] **Step 2:** Build dashboard UI (cards, funnel, reward distribution, trend, readiness list) with skeleton/empty/error states and 15-30 s polling with "last updated". Commit `feat: admin dashboard`.

### Task 12: Admin management screens

**Files:**
- Create: `src/app/(admin)/admin/{participants,activities,spins,rewards,campaigns,team,audit,settings}/page.tsx`, matching `src/app/api/admin/*` routes, `src/server/services/{admin-participants,reward-config,inventory,team,audit}.ts`
- Test: `tests/integration/admin.test.ts`

**Interfaces:**
- Produces: `createRewardConfig(campaignId, weights, terms)` (weights must sum to 100, version auto-increments, rejected if campaign already has spins on current version); `adjustInventory(campaignId, sku, delta, reason, actor)` (reason required, audited); `setCampaignStatus(id, status, actor)` with go-live gate (title, dates, terms version, reward terms, support contact set); `inviteStaff / disableStaff / setRole`; `listAudit(filter)` redacted.

- [ ] **Step 1:** Tests: weights summing to 99 rejected; config edit after first spin rejected; going live with missing settings rejected with a list of what is missing; inventory adjustment without reason rejected; every mutation writes an audit entry without PII; participant list masks phones; full details need explicit permission. Run, FAIL. Implement. Run, PASS.
- [ ] **Step 2:** Build the screens, mirroring the mockup's admin pages (tables, filters, search, destructive-action confirm dialogs). Commit `feat: admin management`.

### Task 13: Staff console UI and reports/CSV

**Files:**
- Create: `src/app/(staff)/staff/{login,page,claims}/page.tsx`, `src/components/staff/{QrScanner,ClaimLookup,CheckInPanel}.tsx`, `src/app/api/admin/reports/export/route.ts`, `src/server/services/csv.ts`, `src/app/(admin)/admin/reports/page.tsx`
- Test: `tests/unit/csv.test.ts`, `tests/integration/export.test.ts`

**Interfaces:**
- Produces: `toCsv(rows: (string|number|boolean|null)[][]): string` neutralising leading `= + - @` and tab/CR and quoting; export route scoped by campaign and filters, PII masked unless permitted, audited.

- [ ] **Step 1:** Tests: cell `=HYPERLINK("x")` exported as `'=HYPERLINK("x")`; commas/quotes/newlines escaped; export row counts equal dashboard counts for same filters; staff role cannot export. Run, FAIL. Implement. Run, PASS.
- [ ] **Step 2:** Staff UI: search participants, confirm check-in, scan QR via camera (HTTPS) with manual code fallback, claim history. Commit `feat: staff console and reports`.

### Task 14: Outbox worker and integration stubs

**Files:**
- Create: `src/server/jobs/outbox.ts`, `src/server/integrations/{miles,coupon}.ts` (interfaces + sandbox implementations), `src/app/api/internal/outbox/route.ts` (secret-protected; run by a scheduler)
- Test: `tests/integration/outbox.test.ts`

**Interfaces:**
- Produces: `processOutbox(limit: number): Promise<{done: number; failed: number}>`; idempotent per `eventId`; external reference stored; failures visible in admin.

- [ ] **Step 1:** Tests: processing the same event twice calls the integration once; failure increments attempts and backs off; permanent failure is surfaced in admin metrics. Run, FAIL. Implement. Run, PASS. Commit `feat: outbox and integration stubs`.

### Task 15: Hardening, e2e and handoff

**Files:**
- Create: `next.config.ts` security headers (CSP, HSTS, etc.), `tests/e2e/*.spec.ts` (Playwright), `README.md`, `docs/runbook.md`

- [ ] **Step 1:** Add secure headers and CSP; verify the app loads without CSP violations. Write the Playwright happy-path (register with dev OTP → check-in → spin → staff redeem → dashboard counts) and run at 390 px and 1440 px.
- [ ] **Step 2:** Run `npm run lint && npm run typecheck && npm test && npm run build`; all pass. README documents env vars, Atlas setup (database user for `pitex` only), seed command, staging checklist from Spec §13 and the pending business decisions. Commit `chore: hardening and docs`.
