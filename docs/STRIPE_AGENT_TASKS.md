# Stripe AI Agent Task Pack

## Agent Mission

Use this file to divide payment implementation into bounded tasks. Agents must verify existing source and stop if repository behavior differs from this document.

Do not implement multiple unrelated areas in one task. Do not describe a feature as complete without tests or build evidence.

Follow `docs/ROADMAP.md` milestone order. Complete each milestone gate before starting the next integration milestone.

## Shared Rules

- Work in the existing Next.js 16 App Router application.
- Use TypeScript strict types.
- Follow existing `src/app/api/*/route.ts` and validation patterns.
- The acceptance demo is no-login: identify the seller by normalized listing email.
- Buyers do not need authentication to create Checkout or view a success confirmation.
- Install `stripe` only through the npm manifest.
- Do not add a publishable key unless an implemented Stripe.js flow requires it.
- Do not commit secrets.
- Do not rewrite the marketplace UI to add the payment flow.
- Do not treat a Stripe redirect or success query parameter as payment confirmation.
- Use `request.text()` for Stripe webhook raw-body verification.
- Use the service-role Supabase client only in server-side Stripe operations that require private payment data, never in client modules.

## Task 1: Stripe and Environment Preparation

Type: setup

1. Add the official `stripe` npm dependency.
2. Update `.env.example` with server-only placeholders and public Supabase variables.
3. Add typed server-side environment validation.
4. Add no real key values.
5. Document Vercel environment configuration.
6. Add and document `scripts/create-stripe-webhook.mjs`.

Exit criteria:

- Dependency is in `package.json` and `package-lock.json`.
- Environment access is server-only.
- No Stripe secret appears in a client module or Git diff.
- Production webhook endpoint registration instructions and script are available.

## Task 2: Supabase Payment Schema

Type: database

1. Add `seller_stripe_accounts` keyed by normalized seller email.
2. Retain or add `seller_email` on listings and index it.
3. Add `orders`.
4. Add indexes and constraints.
5. Add RLS policies and explicit grants.
6. Add an atomic listing fulfillment function or equivalent server-side mechanism.
7. Preserve existing listing and profile behavior.

Exit criteria:

- Migration is safe to run on an existing database.
- Public roles cannot read Stripe account IDs.
- Public payment success data is limited to non-sensitive confirmation fields.
- Duplicate Checkout Session and payment intent values are rejected.

## Task 3: Seller Onboarding Routes

Type: API

Implement:

- `POST /api/stripe/connect`
- Optional `POST /api/stripe/connect/refresh`

Requirements:

- Accept the seller email from the Connect form.
- Normalize email before matching or storing it.
- Verify at least one listing belongs to that email.
- Resolve or create a Stripe account.
- Store account ID and account status by seller email.
- Create hosted Account Link.
- Use server-side return and refresh origins.
- Return structured API errors.

Tests:

- Connect accepts a valid normalized listing seller email.
- Unknown or malformed seller email is rejected.
- A seller email creates or reuses one account.
- Account status is persisted.
- Redirect URL is HTTPS in production configuration.

## Task 4: Checkout Route

Type: API

Implement:

- `POST /api/stripe/checkout`

Requirements:

- Accept only `listingId`.
- Allow anonymous buyer checkout.
- Revalidate UUID and listing existence.
- Reject inactive or sold listings.
- Reject missing or not-ready Stripe accounts.
- Convert server-side `numeric` price to integer minor units.
- Apply a 10% fee.
- Create a direct charge on the seller connected account.
- Apply the application fee to the PaymentIntent.
- Create one pending order tied to the listing, seller email, and Checkout Session.
- Return only the Checkout URL.

Tests:

- The 4242 sandbox card completes payment.
- Unonboarded seller is rejected.
- Buyer cannot submit price or fee.
- Sold listing is rejected.
- A pending reservation is stored before Stripe Checkout creation.
- An open pending session is reused and a second pending order is prevented.

## Task 5: Webhook Fulfillment

Type: API

Implement:

- `POST /api/stripe/webhook`

Requirements:

- Verify signature before parsing or side effects.
- Use raw request body.
- Process Checkout completed and expired events.
- Update order state and Stripe payment intent ID.
- Mark a listing sold only after `payment_status === 'paid'`.
- Use conditional or atomic database operations.
- Record processed event IDs or make operations naturally idempotent.
- Update account status when account capability events arrive.

Tests:

- Missing signature is rejected.
- Invalid signature is rejected.
- Valid payment event records a paid order.
- Duplicate event ID does not duplicate fulfillment.
- Listing transitions from `active` to `sold` once.
- Expired session marks only the pending order and does not mark sold.

## Task 6: Buy Now UI

Type: UI

Add Buy Now only where all server-side prerequisites are known:

- Listing is `active`.
- Listing has a seller.
- Seller Stripe account is ready.

UI states:

- Loading
- Ready
- Sold
- Unavailable
- Checkout error

Do not expose Stripe account state or account IDs outside the seller's own UI.

## Task 7: Seller Onboarding UI

Type: UI

Add a seller settings action:

- `Connect with Stripe`
- `Continue Stripe onboarding`
- `Stripe setup complete`
- `Stripe setup incomplete`

Use redirects for hosted onboarding. Refresh clearly when account status changes.

## Task 8: Success and Order Pages

Type: UI/API

Implement a public order confirmation page.

Requirements:

- Resolve the order server-side by Checkout Session or a safe order identifier.
- Keep pending/paid/expired states distinct.
- Do not trust success query parameters.
- Do not mark listing sold client-side.

## Task 9: Verification

Type: QA

Run the narrowest relevant checks available:

```bash
npm test
npm run lint
npm run build
npm run test:e2e
```

Add Stripe route unit tests and one sandbox Checkout integration test if the test environment supports Stripe and Supabase.

QA must verify:

- No secret keys in source or client bundles.
- Webhook retry and duplicate behavior.
- Listing sold state.
- Platform fee calculation.
- Authentication and RLS boundaries.
- Unonboarded seller cannot receive Checkout.

