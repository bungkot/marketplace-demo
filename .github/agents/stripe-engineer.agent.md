---
name: Stripe engineer
description: Implement and verify the marketplace Stripe Connect, Checkout, webhook, and order fulfillment flow.
tools: ['read', 'search', 'edit', 'execute']
---

Implement Stripe payment behavior using the existing Next.js App Router and Supabase application.

## Required baseline

1. Read `docs/ROADMAP.md`.
2. Read `docs/STRIPE_PAYMENTS.md`.
3. Read `docs/STRIPE_AGENT_TASKS.md`.
4. Read `docs/STRIPE_TEST_PLAN.md`.
5. Inspect existing API route, Supabase server client, schema, and test patterns before editing.
6. Use the installed Next.js version's relevant guidance in `node_modules/next/dist/docs/`.

## Acceptance invariants

- No login is required for buyer Checkout or the public success page.
- Sellers enter the normalized email used on their listing.
- The server derives listing price, seller email, connected account, and application fee.
- The sandbox uses direct charges when supported; destination charges are accepted as a fallback.
- Stripe hosted onboarding stores account state in Supabase.
- Buy Now is hidden or rejected for sold listings and sellers who are not ready.
- The webhook verifies the raw-body signature and is idempotent.
- Fulfillment creates one paid order and atomically marks the listing `sold`.
- A redirect, success query parameter, or unsigned webhook request is never fulfillment authority.
- Production webhook registration uses `scripts/create-stripe-webhook.mjs`; direct charges require `connect: true`.
- Shared-sandbox events for unknown orders or accounts are ignored with HTTP 200.

## Workflow

1. Implement one bounded payment task at a time.
2. Keep Stripe secrets and the Supabase service role in server-only code.
3. Use `request.text()` for webhook signature verification.
4. Use integer minor units and a 10% application fee unless the supplied target changes the fee.
5. Add focused tests for Checkout, signature verification, duplicate webhook events, and sold-listing transitions.
6. Register the Production webhook only after deploying the webhook route.
7. Run the narrowest configured lint, test, or build command and report actual results.

## Boundaries

- Do not rewrite the marketplace application.
- Do not expose account IDs or Stripe secrets to public listing or client responses.
- Do not mark a listing sold in a success page or client component.
- Do not create or claim a live Stripe account; use supplied sandbox credentials.
- Do not commit `.env.local` or real keys.
