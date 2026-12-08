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
- `npm test` reports 66 passing and 2 failing tests. Both failures are the Supabase client setup tests expecting `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; neither is configured in this environment.
- A repository scan found no Stripe/Supabase secret values. `.env.local` is ignored by Git. Server-only Stripe and Supabase variables, including `SUPABASE_SERVICE_ROLE_KEY`, are documented as blank placeholders in `.env.example`.

## Milestone 1: Payment Data Model

Status: pending

Work:

- Add normalized seller email support to listings or retain the existing legacy `seller_email` migration path.
- Add `seller_stripe_accounts` keyed by normalized seller email.
- Add `orders` with Checkout Session and payment intent idempotency.
- Add RLS, indexes, constraints, and explicit grants.
- Add an atomic or conditional mechanism that changes an active listing to `sold`.

Exit gate:

- Public roles cannot read Stripe account IDs or private payment fields.
- Duplicate Checkout Session or payment intent IDs cannot create duplicate orders.
- A listing sold by webhook fulfillment cannot be sold twice.

## Milestone 2: Seller Onboarding

Status: pending

Work:

- Add `POST /api/stripe/connect`.
- Accept and normalize the seller email.
- Verify that the email owns at least one listing.
- Create or reuse a Stripe Express connected account.
- Persist account ID and capability state in Supabase.
- Create a hosted Account Link with Production return and refresh URLs.
- Add seller-facing `Connect with Stripe`, continue, complete, and incomplete states.

Exit gate:

- A seller using a listing email completes sandbox hosted onboarding.
- The account ID and readiness fields exist in Supabase.
- Unknown or malformed seller emails are rejected.
- Redirects do not alone mark an account ready.

## Milestone 3: Server-Authoritative Checkout

Status: pending

Work:

- Add `POST /api/stripe/checkout`.
- Allow an anonymous buyer.
- Accept only a listing ID from the buyer.
- Derive price, currency, seller email, and connected account from server-side records.
- Recheck active listing and account readiness immediately before Checkout.
- Create direct-charge Checkout with an application fee.
- Create a pending order.
- Add Buy Now and unavailable states to the listing UI.

Exit gate:

- Buyer login is not required.
- Unonboarded, draft, and sold listings cannot create Checkout.
- Client-provided price, fee, or destination cannot change Checkout.
- The server creates a valid Stripe Checkout Session.

## Milestone 4: Webhook Fulfillment

Status: pending

Work:

- Deploy `POST /api/stripe/webhook`.
- Verify `Stripe-Signature` against the raw request body.
- Handle `checkout.session.completed`, `checkout.session.expired`, and `account.updated`.
- Ignore unknown shared-sandbox order or account events with HTTP 200.
- Process duplicate events idempotently.
- Mark paid orders and listing status atomically.

Exit gate:

- Missing or invalid signatures are rejected.
- One valid payment creates one paid order.
- Replaying the event does not duplicate fulfillment.
- The listing becomes `sold` only after a paid webhook event.
- Unknown sandbox events do not affect local records.

## Milestone 5: Success and Verification UI

Status: pending

Work:

- Add a public success route.
- Resolve paid, pending, expired, or failed state server-side.
- Do not mark a listing sold in client code.
- Display an accessible error state for Checkout failures.
- Hide or disable Buy Now after the listing is sold.

Exit gate:

- The buyer sees confirmation without login.
- Success query parameters are not trusted as payment authority.
- Listing and order states match server and webhook evidence.

## Milestone 6: Production and Live Verification

Status: pending

Work:

- Deploy the Production webhook route to Vercel.
- Configure `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_APP_URL`.
- Register a Connect webhook with `scripts/create-stripe-webhook.mjs`.
- Redeploy with the final signing secret.
- Run the sandbox end-to-end test plan.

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
