# iZhinga PITEX — Engineering specification
Version 1.0 | Proposed implementation baseline | Amritsar | Asia/Kolkata

## 1. Objective and boundaries
Build a reusable offline campaign platform with a QR-driven mobile customer experience, staff redemption console and administrator dashboard. The campaign has no fixed participant limit. Track unique participants, engagement, first-spin outcomes, reward claims and inventory. This specification and companion HTML are design deliverables, not a deployed service.

## 2. Product decisions and launch gates
- Five first-spin outcomes: 100 Miles 20%, Try Again 15%, Gift from iZhinga 30%, Flat ₹300 OFF 30%, Lucky iZhinger 5%.
- Instagram, Facebook, app download and Google Play rating are visible promotional activities, but voluntary and independent of reward eligibility. Do not incentivise ratings, installs or social engagement. Unlock spin through independent stall participation (e.g. product demonstration or free campaign check-in). Never claim external activity is verified from a click. Review current platform policies and promotion/contest rules before launch.
- Proposed registration: first name, Indian mobile number, OTP; email optional; separate optional marketing consent. Publish campaign terms and privacy notice before registration. One first spin per verified phone per campaign. No purchase required (proposed).
- Proposed Try Again: one bonus spin, separate bonus pool, no further retries. Until business approves bonus probabilities and budget, disable bonus issuance and explain the pending rule in configuration; do not launch with ambiguous terms.
- Pending business decisions: Lucky iZhinger prize, gift SKUs and stock, ₹300 coupon applicability/minimum order/expiry/stacking, Miles integration, eligibility/age terms, reward expiry, OTP vendor, retention period, official social links, app package URL, campaign dates and legal approval.
- Never silently change reward weights or swap unavailable prizes. Pause campaign and escalate on insufficient inventory. Existing issued entitlements remain valid.

## 3. Roles and screen inventory
| Route | Role | Purpose |
|---|---|---|
| /c/[slug] | Public | QR landing, campaign terms, CTA |
| /c/[slug]/register | Public | Name, phone, consent, OTP verification |
| /c/[slug]/activities | Participant | Optional external links, activity statuses, stall check-in |
| /c/[slug]/spin | Participant | Eligibility, wheel, server-assigned result |
| /c/[slug]/reward | Participant | Reward details, unique claim token, expiry, support |
| /staff/login | Staff | Secure login |
| /staff | Staff | Search, check-in, queue, claim QR scan/manual code |
| /staff/claims | Staff | Claim history and status |
| /admin | Admin | KPIs, funnel, reward allocation, inventory alerts |
| /admin/participants | Admin | Search, filters, detail, export |
| /admin/activities | Admin | Link clicks, self-reported and independently verified states |
| /admin/spins | Admin | First/bonus outcomes, timestamps, immutable history |
| /admin/rewards | Admin | Versioned reward rules, stock, coupons, Miles fulfilment |
| /admin/campaigns | Admin | Draft/live/paused/ended, dates, QR source, links |
| /admin/team | Admin | Staff accounts, roles, disable access |
| /admin/reports | Admin | Date/source/staff filters, CSV exports |
| /admin/audit | Admin | Redacted immutable audit trail |
| /admin/settings | Admin | Branding, consent versions, support, integrations |

## 4. Customer flow
QR URL `/c/pitex?src=stall-a` (allowlisted source); record scan event with anonymous session ID, deduplicate analytics separately from raw requests. Landing shows campaign identity, terms, benefits and CTA. Register and verify OTP; existing participant resumes stored state. Activities screen has four independent outbound links, click status, optional self-report, and a distinct stall participation check-in. Staff confirms independent eligibility, or admin config enables free check-in. Spin button only available if campaign is live, within dates, session authenticated, eligibility met and no first spin exists. Server reserves outcome; client animates to server result; reload retrieves same record. Reward screen shows exact terms and claim status; physical prizes claimed at stall, digital prizes issued via integrations. No reward for Try Again itself; bonus handling as approved. Handle offline, expired session, invalid OTP, already played, paused campaign, unavailable stock, failed integration and retry without reallocation.

## 5. Allocation engine
Use batches of 20 first-spin outcomes: [MILES x4, RETRY x3, GIFT x6, COUPON x6, LUCKY x1]. Shuffle using Node crypto.randomInt Fisher–Yates on server; never expose future outcomes. Every completed batch matches target exactly, even as campaign grows. A partial final batch may deviate; do not claim exact percentages for arbitrary totals. At 2,000 first spins: 400/300/600/600/100 respectively. No fixed forecast is needed. Bonus spins use separately approved distribution; first-spin denominator stays unique participants. Do not recalculate previous rewards when attendance changes. Show actual counts, actual shares, target shares, deviation, first vs bonus totals. Project inventory and coupon liability separately; ₹300 face value is not actual realised cost.

Transaction pseudocode (MongoDB replica set required):
```ts
await session.withTransaction(async () => {
  // Re-read authoritative participant, campaign state and eligibility.
  // If spin already exists for campaign + participant + attempt, return it.
  // Find current batch for campaign and active config version.
  // If absent/exhausted, create next sequence batch using unique index;
  // concurrent creation conflicts cause transaction retry.
  // Atomically advance cursor with expected cursor filter; conflict => retry.
  // Reserve applicable gift stock or entitlement, fail transaction if unavailable.
  // Insert immutable spin, update participant, create claim and outbox event.
});
// On duplicate-key or unknown commit result, look up existing spin before retry.
```
Use unique index on `(campaignId, participantId, attempt)` and `(campaignId, configVersion, sequence)`. Maintain campaign batch pointer via transactional compare-and-set. Never return a result until commit succeeds. Idempotency key for requests, not a replacement for unique business keys. Retry transient transaction errors with bounded backoff; log failures. Configuration version locked once first spin occurs; change only via explicit new campaign/version with visible reporting boundaries. Stock reservation must be atomic and reversible only by documented audited process. For stock exhaustion pause; do not skip outcomes. No staff override of assigned outcomes.

## 6. Data model (MongoDB)
All records use ObjectId, UTC timestamps; API exposes ISO timestamps and UI IST. Store money in integer paise; enum states validated server-side.
| Collection | Main fields / indexes |
|---|---|
| campaigns | slug unique, title, timezone, startAt/endAt, status, configVersion, eligibilityMode, links, termsVersion |
| participants | campaignId, phoneHash, encryptedPhone, name, consent, verifiedAt, eligibleAt, staffId; unique campaignId+phoneHash |
| sessions | tokenHash, participantId, expiresAt; TTL |
| otpChallenges | phoneHash, codeHash, attempts, expiresAt; TTL; never log OTP |
| events | campaignId, anonymousSession, participantId?, type, source, createdAt; campaignId+createdAt |
| activityLogs | participantId, activityKey, status clicked/self_reported/verified, evidence metadata, actor, timestamp |
| rewardConfigs | campaignId, version, weights, prizeTerms, bonusRules; unique campaignId+version |
| rewardBatches | campaignId, configVersion, sequence, encrypted or access-restricted outcomes, cursor; compound unique |
| spins | campaignId, participantId, attempt, outcome, batchId, slot, createdAt; compound unique plus unique batchId+slot |
| claims | spinId unique, tokenHash unique, type, status, expiry, claimedBy, claimedAt |
| inventory | campaignId, sku, available, reserved, fulfilled; unique campaignId+sku |
| coupons | claimId unique, codeHash unique, status, amountPaise, expiry, externalId |
| staffUsers | email unique, passwordHash/authProviderId, role, active, campaignScopes |
| auditLogs | actorId, action, entityId, redacted diff, requestId, createdAt |
| outbox | eventId unique, type, payload, status, attempts, nextAttemptAt |

## 7. API contracts
All JSON responses use `{data, requestId}` or `{error:{code,message},requestId}`. Validate via Zod. Session cookie HttpOnly/Secure/SameSite=Lax; CSRF protection for mutations; strict RBAC and campaign scoping. Never accept outcome or allocation percentage from client spin requests.
| Method / path | Input / result |
|---|---|
| GET /api/campaigns/:slug | Public config, terms, allowed links, status (no future outcomes) |
| POST /api/events | Allowlisted event/source; rate limited |
| POST /api/auth/otp/request | phone, campaign slug; generic response |
| POST /api/auth/otp/verify | challengeId, code, name, termsConsent, optional marketingConsent; session |
| GET /api/me | Current participant, eligibility, activity states, existing rewards |
| POST /api/activities/:key | click or self_reported only; no eligibility implication |
| POST /api/staff/check-in | participantId; verify independent participation |
| POST /api/spins | attempt, idempotency key; committed outcome, spinId, claim metadata |
| GET /api/rewards/:id | Owner or authorised staff; status and terms |
| POST /api/staff/claims/redeem | claim token; atomic state transition, audit, stock fulfillment |
| GET /api/admin/overview | filters; counts, ratios, stock, trend |
| GET /api/admin/participants | pagination, search, filters; masked PII by default |
| GET /api/admin/spins | first/bonus filter; paginated immutable results |
| POST/PATCH /api/admin/campaigns | validated draft/settings/status; audit |
| POST /api/admin/reward-configs | weights sum 100, version validation, only authorised admin |
| POST /api/admin/inventory | audited adjustment with reason |
| POST /api/admin/team | invite/disable/role; admin only |
| GET /api/admin/reports/export | scoped CSV; audit; prevent CSV formula injection |
| GET /api/admin/audit | redacted paginated events |

HTTP: 400 invalid, 401 unauthenticated, 403 forbidden, 409 state conflict, 429 rate limit, 503 temporarily unavailable. Idempotent replay returns existing committed result; claim replay returns already claimed status.

## 8. Dashboard metrics
Raw QR scans vs distinct anonymous sessions (not guaranteed unique people); registrations = verified participants; eligibility = verified independent check-ins; first-spin count = distinct committed first spins; bonus count separate; claim rate = fulfilled claimable rewards / issued claimable rewards; activity clicks != follows/install/rating. Date filters use IST boundaries converted to UTC. Source and staff attribution filter all relevant metrics consistently. Show first-spin target vs actual, daily registrations/spins, claims pending, gift available/reserved/fulfilled, coupon issued/redeemed (only confirmed by integration), Miles credited/failed. Mask phone in lists; explicit permission for full details/export. Empty and error states; polling every 15–30s with last updated indicator.

## 9. Architecture and implementation
Next.js App Router + TypeScript strict + MongoDB Atlas replica set + Mongoose + Tailwind + shadcn/ui + Lucide + Motion + Recharts + React Hook Form + Zod. Use server components for read-only views, client components for forms/wheel, Node runtime for database/API/crypto. Auth.js or managed staff auth with MFA; separate OTP participant sessions. Install current mutually compatible stable versions, pin lockfile; verify official docs before coding. Use shared service layer, server-only data access and DTOs. No secrets in NEXT_PUBLIC variables.
```
src/app/(public)/c/[slug]/...
src/app/(staff)/staff/...
src/app/(admin)/admin/...
src/app/api/...
src/components/{ui,customer,staff,admin}/
src/lib/{db,auth,validation,crypto,permissions}/
src/server/{models,repositories,services,integrations,jobs}/
src/types/
tests/{unit,integration,e2e}/
```
Environment: MONGODB_URI, AUTH_SECRET, APP_BASE_URL, OTP_PROVIDER_KEY, PHONE_ENCRYPTION_KEY, PHONE_HMAC_KEY, CLAIM_TOKEN_SECRET, IZHINGA_API_BASE_URL, IZHINGA_API_TOKEN. Use .env.example placeholders only. Queue/outbox worker retries idempotent Miles/coupon integrations; never credit twice; reconcile external reference IDs. Gift QR contains opaque token, not PII. Staff camera uses HTTPS; manual entry fallback.

## 10. Design system
Brand blue #1199FF, vibrant blue #1587F6, deep blue #25314C, magenta #CA0859; neutral background #F5F8FC; restrained blue-to-magenta CTA gradient. Customer mobile-first, 44px minimum touch targets, responsive cards, explicit status, reduced-motion option, keyboard accessible wheel CTA, live announcement of result, readable contrast. Admin sidebar desktop and compact mobile navigation, filters and tables, skeleton/empty/error states, clear destructive confirmations. Use official logo asset when supplied; prototype uses text wordmark. Avoid fake metrics in production; companion prototype uses clearly labelled mock data.

## 11. Security, privacy and reliability
OTP throttles by phone/IP, short expiry, attempt cap, generic responses; CAPTCHA if abuse. HMAC phone lookup with separate encryption key, never plain phone in logs. Staff MFA, least privilege, session expiry, scoped claims, server audit. Signed/opaque high-entropy claim tokens, atomic redemption. HTTPS, CSP, input sanitation, secure headers, dependency scanning, encrypted backups and restore drill. Consent version/timestamp; marketing opt-in independent, withdrawal and deletion request workflow; legal review for applicable Indian privacy and promotion rules. Define retention and delete/anonymise PII while preserving allowed aggregate audit records. No social password collection, no screenshot proof of ratings. Monitor API latency, OTP failure, transaction conflicts, stock low, stuck outbox, fraud spikes; incident runbook and manual support (never manual outcome changes).

## 12. Acceptance tests
- 20/200/2000 committed first spins yield exact distribution; arbitrary partial batch deviation correctly shown.
- 100 concurrent requests for same participant create one spin and one claim; different participants never share slots.
- Crash after commit before response returns same result on retry; aborted transaction consumes no slot.
- Paused/ended campaign, unverified session, ineligible user, exhausted stock cannot spin.
- OTP expiry, resend throttling, invalid code, duplicate phone, cross-campaign access covered.
- Optional activities and rating do not affect spin eligibility; click never reported as verified action.
- Two staff redeem same token: exactly one fulfilment; expired/invalid token rejected.
- Integration retry creates no duplicate Miles/coupon credit; failures surfaced to admin.
- Staff cannot change weights, access other campaign, export unrestricted PII; audit logs capture changes.
- Mobile 320–430px and desktop 1440px, keyboard, reduced motion, slow network, refresh and offline states.
- CSV filters match dashboard counts; timezone boundary correct; formula injection neutralised.

## 13. Deployment and rollout
Create repository, install dependencies, scaffold shadcn, configure lint/typecheck/tests; provision Atlas and indexes; seed draft campaign only. Implement auth/eligibility first, then allocation and claim services, then customer and staff screens, then admin analytics and exports, then integrations. Deploy staging with test OTP and sandbox rewards; load-test peak stall traffic; test QR scan on real Android/iOS devices and poor network. Deploy production on HTTPS (Vercel or existing VPS with Node/reverse proxy/process manager), separate staging/production DBs and secrets; backups, health checks, error monitoring. Print final QR only after domain, terms, rewards and eligibility approval. Train staff on verification, claim and outage fallback. Go-live only after approved stock, prize terms, integrations, security and policy checks.

## 14. Prototype handoff
Open `iZhinga_PITEX_UI.html` directly in a browser. It demonstrates navigation, mock registration/check-in, optional engagement, controlled demo wheel, reward claim, admin screens and filters. It is vanilla HTML/CSS/JS for portable preview, not the Next.js source implementation. Local demo state is not secure and must never be used for real rewards. Replace mock data, OTP, tokens, links and actions with the server contracts above. No real personal data should be entered. No live deployment or integrations have been performed.
