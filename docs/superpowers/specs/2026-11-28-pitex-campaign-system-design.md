# iZhinga PITEX campaign system: design

Status: approved by the owner on 2026-11-28 ("go ahead", build inside `D:\vardan\izhinga-pitex`).
Source of truth for behaviour: `iZhinga_PITEX_Development_Package/iZhinga_PITEX_Build_Spec.md`. The HTML file `iZhinga_PITEX_UI.html` is a visual guide only (its client-side `Math.random` wheel is NOT the model).

## Intent and why
An offline stall campaign platform for PITEX Amritsar. Visitors scan a QR code, register with phone OTP, do a free stall check-in, and spin a wheel once. Staff check people in and redeem prizes. The owner's team uses an admin dashboard to track activity and change settings.

## Goals
- Whole system from spec section 3: public customer flow, staff console, admin dashboard, API, allocation engine, claims, inventory, audit, CSV reports.
- Server-side exact allocation (batches of 20: MILES 4, RETRY 3, GIFT 6, COUPON 6, LUCKY 1) inside a MongoDB transaction; one first spin per verified phone per campaign.
- Dashboard metrics and reports per spec section 8.
- iZhinga brand: blue #1199FF / #1587F6, deep blue #25314C, magenta #CA0859, background #F5F8FC.

## Non-goals
- No real SMS, Miles or coupon integrations yet (interfaces plus test/sandbox implementations only).
- No deployment, no production data, no printed QR.

## Anti-goals
- Never accept an outcome or percentage from the client. Never skip or swap outcomes. No staff override of outcomes. Social/rating activity must never affect eligibility or be called "verified" from a click.

## Constraints
- MongoDB replica set (Atlas) required for transactions. The connection string comes from the owner and lives only in `.env.local` (never committed, never in `NEXT_PUBLIC_*`).
- Pending business decisions (prizes, stock, coupon terms, dates, legal text, OTP vendor) are admin-editable settings; Try Again bonus spins are disabled by default; the campaign starts as a draft and cannot go live until required settings are filled.

## Approaches considered
1. One Next.js app with route groups and a server service layer (chosen): matches spec, one deployment, shared types.
2. Separate API service plus front end: more moving parts, no benefit at this scale.
3. Prototype HTML turned into production: rejected, it is client-side and insecure by design.

## Decisions (made by the builder, owner may change)
- App lives at the root of `D:\vardan\izhinga-pitex`; the `iZhinga_PITEX_Development_Package` folder is left untouched.
- Stack per spec: Next.js App Router, strict TypeScript, Mongoose, Tailwind + shadcn/ui, Zod, React Hook Form, Recharts, Motion, Lucide; Vitest for tests; install current compatible versions and read the bundled Next.js docs first (the repo's AGENTS.md warns of breaking changes).
- OTP: pluggable provider interface; development provider uses a fixed test code and never logs real codes in production.
- Staff/admin auth: email + password with TOTP MFA; participant sessions are separate (OTP). First admin created by a seed script.
- Build order: foundation and models, crypto/auth, allocation engine with tests, customer flow, staff console, admin dashboard, reports/audit, integrations outbox.

## Left to the builder
Exact file layout (follows spec section 9), UI details, test structure, seed data.
