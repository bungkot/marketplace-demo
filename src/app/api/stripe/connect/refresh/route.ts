import {
  apiHandlerWithoutRouteContext,
  assertSameOrigin,
  ApiError,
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
  getStripeServerClient,
  isStripeAccountReady,
  stripeRequest,
} from "@/lib/stripe/server";

export const POST = apiHandlerWithoutRouteContext(async (request, responseHeaders) => {
  assertSameOrigin(request);
  const sellerEmail = parseSellerEmailInput(await readJsonBody(request));
  const supabase = createServiceRoleSupabaseClient();
  const stripe = getStripeServerClient();

  await assertSellerHasListing(supabase, sellerEmail);

  const storedAccount = await getStoredStripeAccount(supabase, sellerEmail);
  if (!storedAccount) {
    throw new ApiError(
      404,
      "STRIPE_ACCOUNT_NOT_FOUND",
      "No Stripe setup was found for this listing email.",
    );
  }

  const stripeAccount = await stripeRequest("account status retrieval", () =>
    stripe.accounts.retrieve(storedAccount.stripeAccountId),
  );
  const readiness = getStripeAccountReadiness(stripeAccount);
  await persistStripeAccount(supabase, sellerEmail, stripeAccount);

  return jsonResponse(
    {
      data: {
        status: isStripeAccountReady(readiness) ? "complete" : "incomplete",
      },
    },
    200,
    responseHeaders,
  );
});
