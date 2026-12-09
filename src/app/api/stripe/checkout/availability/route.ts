import {
  apiHandlerWithoutRouteContext,
  ApiError,
  jsonResponse,
  throwSupabaseError,
} from "@/lib/api/http";
import { parseCheckoutAvailabilityQuery } from "@/lib/api/validation";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";

export const GET = apiHandlerWithoutRouteContext(async (request, responseHeaders) => {
  const listingId = parseCheckoutAvailabilityQuery(
    new URL(request.url).searchParams,
  );
  const supabase = createServiceRoleSupabaseClient();
  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select("id, seller_email, status, price")
    .eq("id", listingId)
    .maybeSingle();

  if (listingError) {
    throwSupabaseError(listingError, "checkout listing lookup");
  }
  if (!listing) {
    throw new ApiError(404, "NOT_FOUND", "Listing not found.");
  }

  if (
    listing.status !== "active" ||
    !listing.seller_email ||
    listing.price <= 0
  ) {
    return jsonResponse(
      { data: { available: false } },
      200,
      responseHeaders,
    );
  }

  const { data: account, error: accountError } = await supabase
    .from("seller_stripe_accounts")
    .select("details_submitted, charges_enabled, payouts_enabled")
    .eq("seller_email", listing.seller_email)
    .maybeSingle();

  if (accountError) {
    throwSupabaseError(accountError, "checkout seller readiness lookup");
  }

  return jsonResponse(
    {
      data: {
        available: Boolean(
          account?.details_submitted &&
            account.charges_enabled &&
            account.payouts_enabled,
        ),
      },
    },
    200,
    responseHeaders,
  );
});
