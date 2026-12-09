import { randomUUID } from "node:crypto";
import type Stripe from "stripe";
import {
  apiHandlerWithoutRouteContext,
  ApiError,
  assertSameOrigin,
  jsonResponse,
  readJsonBody,
  throwSupabaseError,
} from "@/lib/api/http";
import { parseCheckoutCreateInput } from "@/lib/api/validation";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/database.types";
import {
  CHECKOUT_CURRENCY,
  getCheckoutAmounts,
} from "@/lib/stripe/checkout";
import {
  getStoredStripeAccount,
  persistStripeAccount,
} from "@/lib/stripe/onboarding";
import {
  getStripeAccountReadiness,
  getStripeCheckoutUrls,
  getStripeServerClient,
  isStripeAccountReady,
  stripeRequest,
} from "@/lib/stripe/server";

type CheckoutListing = Omit<
  Pick<
    Database["public"]["Tables"]["listings"]["Row"],
    "id" | "title" | "price" | "seller_email" | "status"
  >,
  "seller_email" | "status"
> & {
  seller_email: string;
  status: "active";
};

async function getCheckoutListing(
  supabase: ReturnType<typeof createServiceRoleSupabaseClient>,
  listingId: string,
): Promise<CheckoutListing> {
  const { data, error } = await supabase
    .from("listings")
    .select("id, title, price, seller_email, status")
    .eq("id", listingId)
    .maybeSingle();

  if (error) {
    throwSupabaseError(error, "checkout listing lookup");
  }
  if (!data) {
    throw new ApiError(404, "NOT_FOUND", "Listing not found.");
  }
  const sellerEmail = data.seller_email;
  if (
    data.status !== "active" ||
    typeof sellerEmail !== "string" ||
    !sellerEmail
  ) {
    throw new ApiError(
      409,
      "LISTING_NOT_PURCHASABLE",
      "This listing is not available for purchase.",
    );
  }

  return { ...data, seller_email: sellerEmail, status: "active" };
}

async function getPendingOrder(
  supabase: ReturnType<typeof createServiceRoleSupabaseClient>,
  listingId: string,
) {
  const { data, error } = await supabase
    .from("orders")
    .select(
      "seller_email, stripe_checkout_session_id, amount_cents, created_at",
    )
    .eq("listing_id", listingId)
    .eq("status", "pending")
    .maybeSingle();

  if (error) {
    throwSupabaseError(error, "pending checkout lookup");
  }

  return data;
}

async function updatePendingOrderStatus(
  supabase: ReturnType<typeof createServiceRoleSupabaseClient>,
  stripeCheckoutSessionId: string,
  status: "expired" | "failed",
): Promise<void> {
  const { error } = await supabase
    .from("orders")
    .update({ status })
    .eq("stripe_checkout_session_id", stripeCheckoutSessionId)
    .eq("status", "pending");

  if (error) {
    throwSupabaseError(error, "pending checkout update");
  }
}

function getCheckoutSessionParams(
  listing: CheckoutListing,
  listingId: string,
  amountCents: number,
  platformFeeAmount: number,
): Stripe.Checkout.SessionCreateParams {
  const { successUrl, cancelUrl } = getStripeCheckoutUrls(listingId);

  return {
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: CHECKOUT_CURRENCY,
          product_data: { name: listing.title },
          unit_amount: amountCents,
        },
        quantity: 1,
      },
    ],
    payment_intent_data: {
      application_fee_amount: platformFeeAmount,
    },
    client_reference_id: listingId,
    success_url: successUrl,
    cancel_url: cancelUrl,
  };
}

export const POST = apiHandlerWithoutRouteContext(async (request, responseHeaders) => {
  assertSameOrigin(request);
  const { listingId } = parseCheckoutCreateInput(await readJsonBody(request));
  const supabase = createServiceRoleSupabaseClient();
  const stripe = getStripeServerClient();
  const listing = await getCheckoutListing(supabase, listingId);

  const storedAccount = await getStoredStripeAccount(
    supabase,
    listing.seller_email,
  );
  if (!storedAccount) {
    throw new ApiError(
      409,
      "SELLER_NOT_READY",
      "This seller is not ready to accept payments.",
    );
  }

  const stripeAccount = await stripeRequest("checkout account retrieval", () =>
    stripe.accounts.retrieve(storedAccount.stripeAccountId),
  );
  const readiness = getStripeAccountReadiness(stripeAccount);
  await persistStripeAccount(supabase, listing.seller_email, stripeAccount);
  if (!isStripeAccountReady(readiness)) {
    throw new ApiError(
      409,
      "SELLER_NOT_READY",
      "This seller is not ready to accept payments.",
    );
  }

  const currentListing = await getCheckoutListing(supabase, listingId);
  if (currentListing.seller_email !== listing.seller_email) {
    throw new ApiError(
      409,
      "LISTING_CHANGED",
      "This listing changed. Refresh the page and try again.",
    );
  }

  const amounts = getCheckoutAmounts(currentListing.price);
  const pendingOrder = await getPendingOrder(supabase, listingId);
  if (pendingOrder) {
    if (pendingOrder.seller_email !== currentListing.seller_email) {
      throw new ApiError(
        409,
        "CHECKOUT_IN_PROGRESS",
        "A checkout is already in progress for this listing.",
      );
    }

    if (
      pendingOrder.stripe_checkout_session_id.startsWith(
        "checkout_pending_",
      )
    ) {
      const reservationAge =
        Date.now() - new Date(pendingOrder.created_at).getTime();
      if (reservationAge < 5 * 60 * 1000) {
        throw new ApiError(
          409,
          "CHECKOUT_IN_PROGRESS",
          "Checkout is being prepared for this listing. Please try again shortly.",
        );
      }

      await updatePendingOrderStatus(
        supabase,
        pendingOrder.stripe_checkout_session_id,
        "failed",
      );
    } else {
      const pendingSession = await stripeRequest(
        "pending Checkout Session retrieval",
        () =>
          stripe.checkout.sessions.retrieve(
            pendingOrder.stripe_checkout_session_id,
            {},
            { stripeAccount: storedAccount.stripeAccountId },
          ),
      );

      if (pendingSession.status === "complete") {
        throw new ApiError(
          409,
          "PAYMENT_PROCESSING",
          "Payment confirmation is being processed for this listing.",
        );
      }

      if (
        pendingSession.status === "open" &&
        pendingOrder.amount_cents === amounts.amountCents
      ) {
        if (!pendingSession.url) {
          throw new ApiError(
            502,
            "CHECKOUT_URL_UNAVAILABLE",
            "Stripe did not provide a checkout link. Please try again.",
          );
        }

        return jsonResponse(
          { data: { checkoutUrl: pendingSession.url } },
          200,
          responseHeaders,
        );
      }

      if (pendingSession.status === "open") {
        await stripeRequest("stale Checkout Session expiration", () =>
          stripe.checkout.sessions.expire(
            pendingSession.id,
            {},
            { stripeAccount: storedAccount.stripeAccountId },
          ),
        );
      }

      await updatePendingOrderStatus(
        supabase,
        pendingOrder.stripe_checkout_session_id,
        "expired",
      );
    }
  }

  const latestListing = await getCheckoutListing(supabase, listingId);
  if (latestListing.seller_email !== currentListing.seller_email) {
    throw new ApiError(
      409,
      "LISTING_CHANGED",
      "This listing changed. Refresh the page and try again.",
    );
  }
  const finalAmounts = getCheckoutAmounts(latestListing.price);
  const sessionParams = getCheckoutSessionParams(
    latestListing,
    listingId,
    finalAmounts.amountCents,
    finalAmounts.platformFeeAmount,
  );
  const reservationId = `checkout_pending_${randomUUID()}`;
  const { error: reservationError } = await supabase.from("orders").insert({
    listing_id: listingId,
    seller_email: latestListing.seller_email,
    stripe_checkout_session_id: reservationId,
    amount_cents: finalAmounts.amountCents,
    currency: CHECKOUT_CURRENCY,
    platform_fee_amount: finalAmounts.platformFeeAmount,
  });

  if (reservationError?.code === "23505") {
    throw new ApiError(
      409,
      "CHECKOUT_IN_PROGRESS",
      "A checkout is already in progress for this listing.",
    );
  }
  if (reservationError) {
    throwSupabaseError(reservationError, "checkout reservation creation");
  }

  const idempotencyKey = `listing-checkout-${reservationId.slice(
    "checkout_pending_".length,
  )}`;
  let checkoutSession: Stripe.Checkout.Session;
  try {
    checkoutSession = await stripeRequest("Checkout Session creation", () =>
      stripe.checkout.sessions.create(
        sessionParams,
        {
          stripeAccount: storedAccount.stripeAccountId,
          idempotencyKey,
        },
      ),
    );
  } catch (error) {
    await updatePendingOrderStatus(supabase, reservationId, "failed");
    throw error;
  }

  if (!checkoutSession.url) {
    await stripeRequest("Checkout Session expiration", () =>
      stripe.checkout.sessions.expire(
        checkoutSession.id,
        {},
        { stripeAccount: storedAccount.stripeAccountId },
      ),
    );
    await updatePendingOrderStatus(supabase, reservationId, "failed");
    throw new ApiError(
      502,
      "CHECKOUT_URL_UNAVAILABLE",
      "Stripe did not provide a checkout link. Please try again.",
    );
  }

  const { data: attachedOrder, error: sessionAttachError } = await supabase
    .from("orders")
    .update({ stripe_checkout_session_id: checkoutSession.id })
    .eq("stripe_checkout_session_id", reservationId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (sessionAttachError || !attachedOrder) {
    await stripeRequest("duplicate Checkout Session expiration", () =>
      stripe.checkout.sessions.expire(
        checkoutSession.id,
        {},
        { stripeAccount: storedAccount.stripeAccountId },
      ),
    );
    if (sessionAttachError) {
      await updatePendingOrderStatus(supabase, reservationId, "failed");
      throwSupabaseError(sessionAttachError, "Checkout Session order update");
    }

    throw new ApiError(
      409,
      "CHECKOUT_IN_PROGRESS",
      "This listing checkout changed. Please try again.",
    );
  }

  return jsonResponse(
    { data: { checkoutUrl: checkoutSession.url } },
    200,
    responseHeaders,
  );
});
