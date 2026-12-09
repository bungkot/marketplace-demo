# Stripe Payments Test Plan

## Test Layers

Testing should cover:

1. Pure server validation and fee conversion.
2. Supabase RLS and data constraints.
3. Stripe route behavior.
4. Stripe signature verification.
5. Webhook idempotency.
6. UI states and navigation.
7. One sandbox end-to-end purchase.

## Unit and Integration Tests

### Seller onboarding

- Rejects unknown or malformed seller emails.
- Reuses an existing Stripe account for the seller.
- Stores only the account ID and account capability state.
- Creates an Account Link for a seller email that owns listings.
- Handles Stripe account-not-found or account-state API failures.

### Checkout

- Rejects missing or malformed listing IDs.
- Allows an anonymous buyer to start Checkout.
- Rejects draft and sold listings.
- Rejects sellers with missing Stripe account state.
- Rejects sellers with `charges_enabled = false`.
- Reports Checkout availability without exposing seller account IDs or capability details.
- Calculates integer amount from the listing server record.
- Calculates 10% fee as integer cents.
- Uses the listing seller as the destination.
- Does not accept client-provided amount or seller account.
- Creates a pending order.
- Stores a pending reservation before Stripe session creation.
- Reuses an open pending Checkout Session and prevents multiple pending orders for one listing.

### Webhook

- Rejects an absent Stripe signature.
- Rejects a tampered body.
- Rejects an invalid or expired signature.
- Processes a valid `checkout.session.completed` event once.
- Requires `payment_status = paid`.
- Stores payment intent ID.
- Updates order status to `paid`.
- Updates listing status to `sold` atomically.
- Handles `checkout.session.expired`.
- Processes the same event twice without duplicate state.
- Does not mark a listing sold for non-payment events.
- Shared-sandbox events for unknown orders or accounts are ignored with HTTP 200.

### RLS and grants

- Public users cannot read seller Stripe account IDs or private account state.
- Public users can read only public listing fields needed for Buy Now.
- The public success page looks up an order using the session ID and exposes no buyer/seller email, connected-account ID, or payment identifier.
- Paid confirmation and item/amount details are shown only from a matching paid order record.
- The webhook service role can perform server fulfillment.

## UI Tests

- Listing detail shows Connect with Stripe to an unonboarded seller.
- Listing detail shows Buy Now for an onboarded seller.
- Listing detail hides or disables Buy Now for an unonboarded seller.
- Sold listings do not show Buy Now.
- Listing detail shows an unavailable state if seller payment readiness is missing.
- Checkout API errors produce a visible, accessible error state.
- Success page validates session ID shape and distinguishes pending, paid, expired, failed, refunded, and unavailable states.
- Data-service failures show an accessible retry state without exposing service details.
- Success page never marks an item sold client-side.

## Sandbox End-to-End Flow

Use sandbox Stripe test data and the supplied credentials.

1. Create or open an active listing containing the seller email.
2. Open the Connect page and enter that seller email.
3. Complete hosted Stripe sandbox onboarding.
4. Confirm account state in Supabase.
5. Return to the listing and confirm Buy Now is visible.
6. Click Buy Now without signing in.
7. Complete Checkout with the `4242 4242 4242 4242` sandbox card.
8. Wait for the webhook.
9. Confirm one paid order exists.
10. Confirm listing status is `sold`.
11. Reload listing and confirm Buy Now is absent or disabled.
12. Attempt Checkout again and confirm rejection.

For a second run, resend or replay the same webhook event and confirm no duplicate order or state transition.

### Milestone 6 Production Verification

Use `npm run stripe:production:verify` after configuring the Production environment and deploying the application. The command is read-only; it verifies:

- Required server and public environment values are present.
- `NEXT_PUBLIC_APP_URL` is a public HTTPS origin.
- Stripe secret access succeeds.
- Supabase service-role access can read the payment tables and order status.
- The exact Production webhook URL is registered as a Connect endpoint with completed, expired, and account-updated events.
- `/checkout/success` renders and is publicly reachable.
