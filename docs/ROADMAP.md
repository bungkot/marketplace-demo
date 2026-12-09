# Marketplace Stripe Development Roadmap

## Goal

Deliver a live marketplace payment flow using the existing Next.js, Supabase, and Vercel application.

The only acceptance target is:

1. A seller enters the email used on a listing and completes Stripe sandbox hosted onboarding.
2. Listings belonging to that normalized seller email show Buy Now when onboarding is ready.
3. A no-login buyer pays with `4242 4242 4242 4242` and the seller receives the payment minus a marketplace fee.
4. The success page is visible, one order is saved in Supabase, and the listing becomes `sold`.

This roadmap assumes direct charges on the supplied sandbox. Destination charges are an accepted fallback.

## Milestone 0: Baseline and Guardrails

Status: local baseline verified; external Supabase state remains unverified

Work:

- Verify the Next.js, Supabase, Stripe, and test setup in the actual repository.
- Confirm the active schema and migration state against `supabase-schema.sql`.
- Read `STRIPE_PAYMENTS.md`, `STRIPE_AGENT_TASKS.md`, and `STRIPE_TEST_PLAN.md`.
- Ensure no real Stripe or Supabase secret is in source or client bundles.

Exit gate:

- Current behavior is established from source and tests.
- Payment work is separated from unrelated marketplace changes.
- Environment variables are documented in `.env.example`.

Verification record (2026-12-08):

- The repository uses Next.js 16.5.0, React 19, Supabase SSR/JS, Stripe 23.3.0, Vitest, and Playwright. `npm run lint` and `npm run build` pass.
- Existing application routes cover listings, messages, uploads, and auth; no Stripe payment routes or UI exist yet. The listing API derives values from server-side records and uses existing auth/validation helpers.
- `supabase-schema.sql` defines the current listings, profiles, messages, and listing image schema with RLS and explicit grants. The checked-in migration only adds message read status. A linked Supabase project reference is present locally, but the Supabase CLI is unavailable, so the remote applied migration history and live schema could not be verified.
- Without Supabase environment values, `npm test` has 66 passing and 2 Supabase client setup failures. With non-secret test URL/key placeholders, all 68 tests pass.
- A repository scan found no Stripe/Supabase secret values. `.env.local` is ignored by Git. Server-only Stripe and Supabase variables, including `SUPABASE_SERVICE_ROLE_KEY`, are documented as blank placeholders in `.env.example`.

## Milestone 1: Payment Data Model

Status: schema and types implemented locally; remote migration and database verification pending

Work:

- Add normalized seller email support to listings or retain the existing legacy `seller_email` migration path.
- Add `seller_stripe_accounts` keyed by normalized seller email.
- Add `orders` with Checkout Session and payment intent idempotency.
- Add RLS, indexes, constraints, and explicit grants.
- Add an atomic or conditional mechanism that changes an active listing to `sold`.

Implementation record (2026-12-08):

- Added `20261208222900_marketplace_payment_data.sql` and synchronized `supabase-schema.sql` and the typed Supabase database model.
- Listing seller email is backfilled and normalized, then maintained from the authenticated user's email by a database trigger. It is not granted to public or authenticated roles; the server `service_role` receives only the fields needed for payment flows.
- `seller_stripe_accounts` and `orders` have RLS enabled, no public/authenticated grants, explicit `service_role` grants, normalized email constraints, and supporting indexes. Checkout Session IDs and non-null Payment Intent IDs are unique.
- `complete_marketplace_order` atomically changes only an active listing and its pending order to sold/paid. A retry with the same session and Payment Intent is idempotent; another order cannot sell an already-sold listing.
- `npm run lint`, `npm run build`, and all 68 unit tests pass. Tests do not execute SQL migrations; the remote Supabase migration state remains unverified because the Supabase CLI is unavailable.

Exit gate:

- Public roles cannot read Stripe account IDs or private payment fields.
- Duplicate Checkout Session or payment intent IDs cannot create duplicate orders.
- A listing sold by webhook fulfillment cannot be sold twice.

## Milestone 2: Seller Onboarding

Status: onboarding implementation and local verification complete; remote Supabase migration and sandbox onboarding remain unverified

Work:

- Add `POST /api/stripe/connect`.
- Accept and normalize the seller email.
- Verify that the email owns at least one listing.
- Create or reuse a Stripe Express connected account.
- Persist account ID and capability state in Supabase.
- Create a hosted Account Link with Production return and refresh URLs.
- Add seller-facing `Connect with Stripe`, continue, complete, and incomplete states.

Implementation and verification record:

- Added public `POST /api/stripe/connect` and `POST /api/stripe/connect/refresh` routes. Both normalize the listing email and verify a matching listing before accessing account state. The connect route creates an Express account with a stable idempotency key or retrieves the existing account, persists its readiness fields, and returns a hosted Account Link only when setup is incomplete.
- Added fixed Stripe callback URLs derived from `NEXT_PUBLIC_APP_URL`; Production requires HTTPS. The routes return only setup status and the hosted onboarding URL, never the Stripe account ID or Stripe objects.
- Added a public `/settings/stripe` seller page and account-menu link. The page preserves the normalized seller email in tab-scoped session storage across Stripe's redirect and refreshes account state from Stripe before displaying readiness.
- Added focused validation, route, callback-URL, proxy, and UI tests. `npm run lint`, all 81 unit tests, and `npm run build` pass with non-secret placeholder configuration. The production build includes the onboarding page and both API routes.
- The live Supabase migration has not been applied or verified, and a real Stripe sandbox onboarding session has not been run. End-to-end hosted onboarding therefore remains unverified.

Exit gate:

- A seller using a listing email completes sandbox hosted onboarding.
- The account ID and readiness fields exist in Supabase.
- Unknown or malformed seller emails are rejected.
- Redirects do not alone mark an account ready.

## Milestone 3: Server-Authoritative Checkout

Status: checkout implementation complete locally; Supabase migration and sandbox checkout remain unverified

Work:

- Add `POST /api/stripe/checkout`.
- Allow an anonymous buyer.
- Accept only a listing ID from the buyer.
- Derive price, currency, seller email, and connected account from server-side records.
- Recheck active listing and account readiness immediately before Checkout.
- Create direct-charge Checkout with an application fee.
- Create a pending order.
- Add Buy Now and unavailable states to the listing UI.

Implementation and verification record:

- Added anonymous `POST /api/stripe/checkout` and a read-only availability endpoint. Checkout accepts only a UUID listing ID, derives seller, title, price, and currency from Supabase, retrieves current Stripe account readiness, and rechecks listing status before session creation.
- Checkout uses a connected-account direct charge with a server-calculated 10% application fee. It inserts one pending order reservation before creating the Stripe Session, then attaches the Session ID before returning only the hosted Checkout URL. A partial unique index prevents more than one pending checkout per listing; open sessions are reused and stale sessions are expired before replacement.
- Added `/api/stripe/checkout/availability`, which returns only a boolean based on active listing and persisted seller readiness. Listing detail displays Buy Now only when that check succeeds, reports unavailable/sold/error states, and redirects only to a validated Stripe Checkout URL. Item detail pages are public so buyers do not need marketplace login.
- Added a migration and synchronized `supabase-schema.sql` for the one-pending-checkout-per-listing constraint. Focused API, price/fee, availability, UI, and public-route tests pass.
- The new migration has not been applied to Supabase, and a real sandbox Checkout payment and webhook fulfillment have not been run. The success page and paid-to-sold webhook remain Milestones 4–5.

Exit gate:

- Buyer login is not required.
- Unonboarded, draft, and sold listings cannot create Checkout.
- Client-provided price, fee, or destination cannot change Checkout.
- The server creates a valid Stripe Checkout Session.

## Milestone 4: Webhook Fulfillment

Status: webhook implementation and local verification complete; Production deployment, remote Supabase validation, and sandbox event verification remain pending

Work:

- Deploy `POST /api/stripe/webhook`.
- Verify `Stripe-Signature` against the raw request body.
- Handle `checkout.session.completed`, `checkout.session.expired`, and `account.updated`.
- Ignore unknown shared-sandbox order or account events with HTTP 200.
- Process duplicate events idempotently.
- Mark paid orders and listing status atomically.

Implementation and verification record (2026-12-08):

- Added `POST /api/stripe/webhook`. It verifies `Stripe-Signature` against the unmodified request text and server-only `STRIPE_WEBHOOK_SECRET` before creating a service-role Supabase client. Missing or invalid signatures are rejected; the raw body is size-limited.
- `checkout.session.completed` is fulfilled only when `payment_status` is `paid`, the session amount/currency/listing reference match the pending order, and the signed Connect account matches the seller's stored account. Fulfillment uses the existing `complete_marketplace_order` RPC, which atomically marks the pending order paid and the active listing sold.
- `checkout.session.expired` conditionally expires only a matching pending order. `account.updated` updates capability flags only for a matching connected-account ID. Replays are safe through the atomic RPC and conditional status update; unknown sandbox events, orders, and accounts are acknowledged without affecting local records.
- Added signature, paid/unpaid, replay, mismatch, expiration, account ownership/update, and unknown-event tests. All 112 unit tests pass with non-secret placeholder Supabase settings; `npm run lint` and `npm run build` pass. The build registers `/api/stripe/webhook` as a dynamic route.
- The payment migrations have not been applied to remote Supabase, and the webhook has not been deployed or exercised with a Stripe sandbox delivery. Production fulfillment remains unverified.

Exit gate:

- Missing or invalid signatures are rejected.
- One valid payment creates one paid order.
- Replaying the event does not duplicate fulfillment.
- The listing becomes `sold` only after a paid webhook event.
- Unknown sandbox events do not affect local records.

## Milestone 5: Success and Verification UI

Status: implementation and local verification complete; remote Supabase and sandbox verification remain pending

Work:

- Add a public success route.
- Resolve paid, pending, expired, or failed state server-side.
- Do not mark a listing sold in client code.
- Display an accessible error state for Checkout failures.
- Hide or disable Buy Now after the listing is sold.

Implementation and verification record:

- Added public `/checkout/success`, which validates the Stripe Checkout Session ID format and reads the matching order status from the server-side Supabase service role. The return parameter only selects an order; a paid confirmation is shown only when the stored order is `paid`.
- The page exposes only order status and, for paid orders, the item title and total. It does not expose seller/buyer email, connected-account IDs, or payment identifiers, and it never changes order or listing state.
- Added accessible paid, pending, expired, failed, refunded, unavailable, loading, and data-service error states. Pending orders can be rechecked without creating a new Checkout session. Added the exact success route to the public proxy allowlist.
- Verified the existing listing detail and server availability checks do not offer Buy Now for sold listings. Added coverage for session validation, server-selected fields/statuses, public access, paid/pending/error UI, and retry behavior.
- `npm test` passes all 124 tests with non-secret placeholder Supabase configuration; `npm run lint`, `npx tsc --noEmit`, and `npm run build` pass. The production build includes `/checkout/success`. A local HTTP request returned 200 for an invalid-session page and rendered the unverified state; browser screenshot inspection was unavailable because Chromium is not installed and the integrated browser could not connect to the local server.
- Remote migrations, hosted Stripe onboarding/checkout, and webhook-driven fulfillment remain unverified. These are external Milestone 6 checks.

Exit gate:

- The buyer sees confirmation without login.
- Success query parameters are not trusted as payment authority.
- Listing and order states match server and webhook evidence.

## Milestone 6: Production and Live Verification

Status: repository preparation complete; live deployment and Stripe/Supabase verification blocked by missing external access

Work:

- Deploy the Production webhook route to Vercel.
- Configure `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_APP_URL`.
- Register a Connect webhook with `scripts/create-stripe-webhook.mjs`.
- Redeploy with the final signing secret.
- Run the sandbox end-to-end test plan.

Repository preparation and verification record:

- Added `npm run stripe:production:verify` as a read-only production check. It requires all server and public environment values, rejects non-HTTPS app origins, verifies Stripe and Supabase reachability, checks the payment tables and order status field, and verifies the exact Production Connect webhook URL and required events.
- The verifier checks the public success route and never prints secret values or creates Checkout, order, listing, or webhook mutations.
- Added no live credentials or `.env.local` values to the repository. Vercel and GitHub CLI are currently unauthenticated, and no linked Supabase project or local payment environment is available in this workspace.
- Live deployment, remote migration application, webhook registration/signing-secret redeploy, hosted onboarding, sandbox Checkout, and replay evidence remain external gates for this milestone.

Exit gate:

- Hosted seller onboarding succeeds.
- Buy Now opens Checkout.
- Card `4242 4242 4242 4242` succeeds.
- The seller receives the charge minus the platform fee.
- One order is saved and the listing shows sold.
- A public Production URL is ready to share.

## Milestone Dependencies

```text
Baseline
  -> Payment Data Model
  -> Seller Onboarding
  -> Server-Authoritative Checkout
  -> Webhook Fulfillment
  -> Success and Verification UI
  -> Production and Live Verification
```

The data model, Checkout, webhook, and UI work may be reviewed independently, but must not be claimed complete until their dependency gate and integration verification pass.

## Definition of Done

A milestone is done only when:

- Source changes are in the repository.
- Focused tests cover the milestone behavior.
- Existing lint, build, and test commands pass where applicable.
- Secrets remain server-only.
- The relevant Stripe and Supabase evidence is available.
- The public app has been verified for the target flow.
