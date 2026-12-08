# GitHub Copilot context

The repository workflow is in [`AGENTS.md`](../AGENTS.md). Read [`docs/ROADMAP.md`](../docs/ROADMAP.md), [`docs/STRIPE_PAYMENTS.md`](../docs/STRIPE_PAYMENTS.md), [`docs/STRIPE_AGENT_TASKS.md`](../docs/STRIPE_AGENT_TASKS.md), and [`docs/STRIPE_TEST_PLAN.md`](../docs/STRIPE_TEST_PLAN.md) before Stripe implementation or review work.

## Verified project state

- This is a Next.js 16 App Router, React 19, TypeScript, Tailwind, Supabase, and Vercel project.
- The marketplace source exists under `src/` and scripts/tests exist in `package.json`.
- Supabase listings use `seller_id`, `category_id`, `price`, `location`, and `status`; the schema also retains legacy email columns during migration.
- The current schema adds RLS and authenticated owner checks for listings and listing images. Review [`supabase-schema.sql`](../supabase-schema.sql) when changing access rules.
- Establish behavior from source and tests, not only from roadmap or historical documentation.

## Stripe acceptance target

The live implementation is complete only when:

1. A seller enters the email used on their listing and completes Stripe sandbox hosted onboarding.
2. Listings belonging to that normalized seller email show Buy Now when the connected account is ready.
3. Checkout accepts `4242 4242 4242 4242`, routes payment minus a platform fee to the seller, and does not require buyer login.
4. A success page appears, one order is saved in Supabase, and the listing becomes `sold`.

Use direct charges on the supplied Stripe sandbox. A destination charge is also accepted. Never trust a success URL or Stripe redirect for fulfillment; verify webhook signatures and complete fulfillment idempotently server-side.
Never commit or expose Stripe or Supabase secret keys.
Use [scripts/create-stripe-webhook.mjs](../scripts/create-stripe-webhook.mjs) only after deploying the Production webhook route; register Connect endpoints with `connect: true`, and ignore unknown shared-sandbox events.

## Copilot customizations

- Select a profile from `.github/agents/` only when its role matches the task. The Stripe engineer handles payment implementation; QA reviewer and accessibility runtime tester are intended to be read-only.
- Skills in `.github/skills/` are optional, task-specific resources. Load only a relevant skill; do not treat their presence as a requirement to use them.
- Custom instruction and agent files are model guidance, not enforcement. Their presence does not prove a specific Copilot harness or feature loaded them.
- When a task depends on a customization, verify discovery and behavior in the intended Copilot experience. Report missing tools, unsupported features, and unverified behavior explicitly.

Keep this file specific to GitHub Copilot. Put shared repository rules in `AGENTS.md` and project facts in their owning files under `docs/` or the schema. Create a separate durable handoff document only when cross-session state materially needs to be preserved.
