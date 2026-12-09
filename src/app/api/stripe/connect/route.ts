import { createHash } from "node:crypto";
import {
  apiHandlerWithoutRouteContext,
  assertSameOrigin,
  jsonResponse,
  readJsonBody,
} from "@/lib/api/http";
import { parseSellerEmailInput } from "@/lib/api/validation";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";
import {
  assertSellerHasListing,
  getStoredStripeAccount,
  persistStripeAccount,
} from "@/lib/stripe/onboarding";
import {
  getStripeAccountReadiness,
  getStripeOnboardingUrls,
  getStripeServerClient,
  isStripeAccountReady,
  stripeRequest,
} from "@/lib/stripe/server";

export const POST = apiHandlerWithoutRouteContext(async (request, responseHeaders) => {
  assertSameOrigin(request);
  const sellerEmail = parseSellerEmailInput(await readJsonBody(request));
  const { returnUrl, refreshUrl } = getStripeOnboardingUrls();
  const supabase = createServiceRoleSupabaseClient();
  const stripe = getStripeServerClient();

  await assertSellerHasListing(supabase, sellerEmail);

  const storedAccount = await getStoredStripeAccount(supabase, sellerEmail);
  const stripeAccount = storedAccount
    ? await stripeRequest("account retrieval", () =>
        stripe.accounts.retrieve(storedAccount.stripeAccountId),
      )
    : await stripeRequest("account creation", () =>
        stripe.accounts.create(
          {
            email: sellerEmail,
            controller: {
              fees: { payer: "application" },
              losses: { payments: "application" },
              requirement_collection: "stripe",
              stripe_dashboard: { type: "express" },
            },
            capabilities: {
              card_payments: { requested: true },
              transfers: { requested: true },
            },
          },
          {
            idempotencyKey: `seller-account-${createHash("sha256")
              .update(sellerEmail)
              .digest("hex")}`,
          },
        ),
      );

  const readiness = getStripeAccountReadiness(stripeAccount);
  await persistStripeAccount(supabase, sellerEmail, stripeAccount);

  if (isStripeAccountReady(readiness)) {
    return jsonResponse(
      { data: { status: "complete" } },
      200,
      responseHeaders,
    );
  }

  const accountLink = await stripeRequest("account link creation", () =>
    stripe.accountLinks.create({
      account: stripeAccount.id,
      type: "account_onboarding",
      return_url: returnUrl,
      refresh_url: refreshUrl,
    }),
  );

  return jsonResponse(
    {
      data: {
        status: "incomplete",
        onboardingUrl: accountLink.url,
      },
    },
    200,
    responseHeaders,
  );
});
