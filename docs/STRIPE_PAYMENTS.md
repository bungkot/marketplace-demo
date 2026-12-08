# Stripe Payments Implementation Brief

## Purpose

This document defines the planned Stripe Connect payment flow for the marketplace. It is an implementation specification, not evidence that payments exist in the application.

The payment work must be built on the existing Next.js App Router, Supabase authentication, and Supabase data model. Do not create a replacement marketplace or bypass existing API and validation patterns.

## Definitive Acceptance Target

The live-site implementation is complete only when all four of these behaviors work:

1. A seller can open the Connect page, enter the email used on their listing, and complete Stripe hosted onboarding.
2. Every listing owned by that seller email shows Buy Now when the connected account is ready.
3. Checkout accepts the sandbox card `4242 4242 4242 4242`; the seller receives the charge minus the platform fee.
4. The buyer sees a success page, one order is saved in Supabase, and the listing is marked `sold`.

No login is required by this exercise. The seller is identified by the normalized email address stored on listings. A buyer can pay without an account.

## Scope

Implement the following flow:

1. A seller enters their listing email on the Connect page and creates or resumes a Stripe account.
2. The account is stored in Supabase and can receive Checkout payments.
3. A buyer starts Checkout for an active listing owned by an onboarded seller.
4. Stripe routes the payment to the seller and retains a configurable marketplace platform fee.
5. The Stripe webhook verifies and records the successful payment.
6. The listing becomes `sold` and is no longer purchasable.
7. The buyer sees an order confirmation page.

## Required External Services

Use only the sandbox credentials supplied for this exercise.

Server-only environment variables:

```dotenv
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_APP_URL=
```

The existing public Supabase variables remain required:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Rules:

- Never expose `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, or `SUPABASE_SERVICE_ROLE_KEY` to client components.
- Never commit real keys or `.env.local`.
- Configure the secret and webhook variables in Vercel for Preview and Production as appropriate.
- `NEXT_PUBLIC_APP_URL` must be the public HTTPS origin for callbacks and Checkout success/cancel URLs.

## Webhook Setup

Deploy the `/api/stripe/webhook` route before registering the endpoint. Register only a public Production URL, never a preview URL.

Set these server-only values in `.env.local`:

```dotenv
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_WEBHOOK_URL=https://YOUR-PRODUCTION-APP.vercel.app/api/stripe/webhook
NEXT_PUBLIC_APP_URL=https://YOUR-PRODUCTION-APP.vercel.app
```

Then run once:

```bash
npm run stripe:webhook:create
```

The registration script:

- Requires `STRIPE_SECRET_KEY`.
- Uses `STRIPE_WEBHOOK_URL` or derives the URL from `NEXT_PUBLIC_APP_URL`.
- Rejects localhost and non-HTTPS URLs.
- Creates a Connect webhook endpoint for direct charges.
- Enables `checkout.session.completed`, `checkout.session.expired`, and `account.updated`.
- Reuses an endpoint already registered at the exact production URL instead of creating a duplicate.
- Prints the one-time signing secret; save it as `STRIPE_WEBHOOK_SECRET` and redeploy.

For direct charges, `connect: true` is required because Checkout events originate from the seller's connected account. If the implementation switches to destination charges, create a platform endpoint with `connect: false`.

The Stripe sandbox webhook can receive events belonging to other candidates. The webhook route must verify the signature, ignore unknown order/account IDs, and return `200` for events it does not own. Delete only endpoints created for this app.

For local development, use the Stripe CLI:

```bash
stripe listen --api-key YOUR_SECRET_KEY --forward-connect-to localhost:3000/api/stripe/webhook
```

Use the temporary CLI signing secret only in local `.env.local` while that listener runs.

## Existing Integration Context

The verified application already includes:

- Next.js App Router route handlers under `src/app/api/`.
- Supabase authentication and server-side session helpers.
- Listings with `seller_id`, `category_id`, `price`, `location`, and `status`.
- Listing status values: `draft`, `active`, and `sold`.
- API validation and same-origin helpers.
- A `profiles` table keyed by `auth.users.id`.

The implementation must:

- Preserve existing Supabase authentication behavior, but do not require authentication for the acceptance demo.
- Identify sellers with a normalized listing email address.
- Continue validating prices and UUIDs server-side.
- Never trust listing, seller, or price values supplied by the buyer.
- Keep page-level proxy checks separate from route-handler authorization.

## Proposed Routes

### Seller onboarding

```text
POST /api/stripe/connect
POST /api/stripe/connect/refresh
```

The connect route should:

1. Accept and validate the seller email entered on the Connect page.
2. Normalize the email with `trim().toLowerCase()`.
3. Verify that at least one listing belongs to that seller email.
4. Create or reuse a Stripe Express account.
5. Store the Stripe account ID and current onboarding state by normalized seller email in Supabase.
6. Create an Account Link and return a hosted onboarding URL.

Onboarding return and refresh URLs must use the deployed HTTPS origin.

Do not mark onboarding complete based only on the redirect. Verify account state or an account-updated webhook before enabling purchases.

### Checkout

```text
POST /api/stripe/checkout
GET  /api/stripe/orders/[sessionId]
```

The checkout route should:

1. Allow the buyer to start Checkout without login.
2. Accept only a listing ID from the request.
3. Look up the listing and seller email from Supabase.
4. Reject drafts, sold listings, missing sellers, and sellers without Stripe onboarding.
5. Derive the amount and currency from the server-side listing record.
6. Recheck listing status immediately before creating a Checkout Session.
7. Create a `payment` Checkout Session as a direct charge on the seller's connected account with a 10% application fee.
8. Store a pending order before or concurrently with session creation.
9. Return only the hosted Checkout URL.

Use Stripe line items or redirect URLs from the server; do not let the client submit a price, fee, or destination account.

### Success page

Add a public success route such as `/checkout/success`.

The page must confirm the order through server-side Checkout Session or webhook data, not by trusting success query parameters alone. It should show only the paid order confirmation; no buyer login is required for the acceptance demo.

The client-side success page must not mark a listing as sold. The webhook is authoritative.

### Webhook

```text
POST /api/stripe/webhook
```

The webhook route must:

- Read the unmodified raw request body.
- Verify `Stripe-Signature` with `STRIPE_WEBHOOK_SECRET`.
- Process events exactly once.
- Use the Supabase service role only for server-side webhook writes.
- Handle `checkout.session.completed`, `checkout.session.expired`, and relevant account updates.
- Never treat webhook success based on a signature-free request or client return.

## Stripe Connect and Fee Model

Use direct charges for the supplied sandbox:

- Create the Checkout PaymentIntent on the connected account with `stripeAccount: sellerAccountId`.
- Platform fee: `payment_intent_data.application_fee_amount`
- Destination charges are acceptable but are not required for the target.
- Currency: choose and consistently store one currency, preferably `usd`
- Amount: integer minor units, for example cents
- Fee: round `listingPriceCents * 10 / 100`

Before allowing Buy Now:

- `details_submitted` must be true.
- `charges_enabled` must be true.
- `payouts_enabled` should be checked for the seller payout requirement, although sandbox behavior may differ.
- The connected account ID must belong to the current listing seller.

## Data Model Requirements

Add payment fields without exposing Stripe account secrets or identifiers through public Supabase grants.

### Seller Stripe state

Use a dedicated `seller_stripe_accounts` table keyed by seller email. A separate account may also be linked to an authenticated profile, but email mapping is required for the no-login acceptance target.

Suggested columns:

```text
seller_email           text primary key
stripe_account_id      text unique not null
details_submitted      boolean not null default false
charges_enabled        boolean not null default false
payouts_enabled        boolean not null default false
created_at             timestamptz not null
updated_at             timestamptz not null
```

Store seller email on each listing or migrate the existing legacy `seller_email` column into a retained, indexable listing field. Normalize it when writing and reading so capitalization does not prevent matching.

Do not grant seller Stripe account data to `anon`.

The seller should be able to select their own account state; a public listing cannot expose the account ID.

### Orders

Suggested `orders` table:

```text
id                         uuid primary key
listing_id                 uuid not null
buyer_email                text
seller_email               text not null
stripe_checkout_session_id text unique not null
stripe_payment_intent_id   text unique
amount                     numeric(12,2) or integer cents
currency                   text
platform_fee_amount        integer
status                     text
created_at                 timestamptz not null
updated_at                 timestamptz not null
```

Suggested order states:

```text
pending
paid
expired
failed
refunded
```

Add a unique constraint or equivalent idempotency key for Stripe Checkout Session IDs and payment intent IDs.

## Idempotency and Concurrency

The webhook and checkout routes must be safe to retry.

- Use one pending order per listing or Checkout Session.
- Use Stripe idempotency keys for session creation.
- Make webhook event processing idempotent.
- Store processed Stripe event IDs or ensure each state transition is naturally repeatable.
- Mark listing sold with a conditional update that requires `status = 'active'`.
- If the listing was already sold, do not overwrite or duplicate the order.
- Recheck availability at checkout creation and webhook fulfillment.

## Security Requirements

- Verify the webhook signature.
- The no-login demo may omit buyer authentication and same-origin validation only when the route remains a server-authoritative Checkout Session creator.
- Seller onboarding should validate the email and ensure the email owns at least one listing before enabling the Stripe account.
- Derive listing, seller email, amount, seller account, and application fee from server-side records.
- Do not permit a buyer to select an arbitrary `seller_email`, `seller_id`, `price`, or `application_fee_amount`.
- Keep service-role credentials server-only.
- Do not log full Stripe objects, secrets, session secrets, or webhook payload values containing sensitive data.
- Preserve RLS as a second boundary.
- Do not expose Stripe account IDs to public listing API responses.

## Verification Checklist

Do not claim the Stripe feature is complete until all items have evidence:

- Seller can enter the email on their listing and complete sandbox hosted onboarding.
- The Stripe account ID is stored in Supabase.
- Active listings from onboarded sellers show Buy Now.
- Active listings from unonboarded sellers do not show Buy Now and checkout is rejected.
- Checkout is created with server-derived listing price.
- The platform fee is 10% and the connected account receives the remainder.
- Invalid/expired signatures are rejected.
- Duplicate webhook events do not duplicate orders or listing transitions.
- A successful payment creates one paid order.
- The webhook changes the listing status to `sold`.
- Sold listings are unavailable to Checkout.
- A buyer can view the success page without login.
- Stripe and Supabase secrets are absent from the Git tree and client bundles.
