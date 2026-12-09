import type Stripe from "stripe";
import {
  apiHandlerWithoutRouteContext,
  ApiError,
  assertContentLengthAtMost,
  jsonResponse,
  throwSupabaseError,
} from "@/lib/api/http";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/database.types";
import {
  getStripeServerClient,
  getStripeWebhookSecret,
} from "@/lib/stripe/server";

const maximumWebhookBodyBytes = 1024 * 1024;

type ServiceRoleSupabaseClient = ReturnType<
  typeof createServiceRoleSupabaseClient
>;
type CheckoutOrder = Pick<
  Database["public"]["Tables"]["orders"]["Row"],
  "listing_id" | "seller_email" | "amount_cents" | "currency"
>;

async function findOrderByCheckoutSession(
  supabase: ServiceRoleSupabaseClient,
  sessionId: string,
): Promise<CheckoutOrder | null> {
  const { data, error } = await supabase
    .from("orders")
    .select("listing_id, seller_email, amount_cents, currency")
    .eq("stripe_checkout_session_id", sessionId)
    .maybeSingle();

  if (error) {
    throwSupabaseError(error, "webhook Checkout order lookup");
  }

  return data;
}

async function belongsToConnectedAccount(
  supabase: ServiceRoleSupabaseClient,
  sellerEmail: string,
  connectedAccountId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("seller_stripe_accounts")
    .select("stripe_account_id")
    .eq("seller_email", sellerEmail)
    .maybeSingle();

  if (error) {
    throwSupabaseError(error, "webhook seller account lookup");
  }

  return data?.stripe_account_id === connectedAccountId;
}

function assertSessionMatchesOrder(
  session: Stripe.Checkout.Session,
  order: CheckoutOrder,
): void {
  if (
    session.mode !== "payment" ||
    session.client_reference_id !== order.listing_id
  ) {
    throw new ApiError(
      500,
      "WEBHOOK_ORDER_MISMATCH",
      "Stripe Checkout does not match its marketplace order.",
    );
  }
}

function getPaymentIntentId(
  paymentIntent: Stripe.Checkout.Session["payment_intent"],
): string | null {
  if (typeof paymentIntent === "string") {
    return paymentIntent;
  }

  return paymentIntent?.id ?? null;
}

async function handleCheckoutCompleted(
  session: Stripe.Checkout.Session,
  connectedAccountId: string | null | undefined,
): Promise<void> {
  if (session.payment_status !== "paid" || !connectedAccountId) {
    return;
  }

  const supabase = createServiceRoleSupabaseClient();
  const order = await findOrderByCheckoutSession(supabase, session.id);
  if (!order) {
    return;
  }
  if (
    !(await belongsToConnectedAccount(
      supabase,
      order.seller_email,
      connectedAccountId,
    ))
  ) {
    return;
  }

  assertSessionMatchesOrder(session, order);
  if (
    session.amount_total !== order.amount_cents ||
    session.currency !== order.currency
  ) {
    throw new ApiError(
      500,
      "WEBHOOK_ORDER_MISMATCH",
      "Stripe Checkout totals do not match the marketplace order.",
    );
  }

  const paymentIntentId = getPaymentIntentId(session.payment_intent);
  if (!paymentIntentId) {
    throw new ApiError(
      500,
      "WEBHOOK_PAYMENT_INTENT_MISSING",
      "A paid Checkout Session has no PaymentIntent.",
    );
  }

  const { data: completed, error } = await supabase.rpc(
    "complete_marketplace_order",
    {
      p_checkout_session_id: session.id,
      p_payment_intent_id: paymentIntentId,
    },
  );

  if (error) {
    throwSupabaseError(error, "webhook order fulfillment");
  }
  if (!completed) {
    throw new ApiError(
      500,
      "ORDER_FULFILLMENT_CONFLICT",
      "The paid order could not be fulfilled.",
    );
  }
}

async function handleCheckoutExpired(
  session: Stripe.Checkout.Session,
  connectedAccountId: string | null | undefined,
): Promise<void> {
  if (!connectedAccountId) {
    return;
  }

  const supabase = createServiceRoleSupabaseClient();
  const order = await findOrderByCheckoutSession(supabase, session.id);
  if (!order) {
    return;
  }
  if (
    !(await belongsToConnectedAccount(
      supabase,
      order.seller_email,
      connectedAccountId,
    ))
  ) {
    return;
  }

  assertSessionMatchesOrder(session, order);
  if (
    (session.amount_total !== null &&
      session.amount_total !== order.amount_cents) ||
    (session.currency !== null && session.currency !== order.currency)
  ) {
    throw new ApiError(
      500,
      "WEBHOOK_ORDER_MISMATCH",
      "Stripe Checkout totals do not match the marketplace order.",
    );
  }

  const { error } = await supabase
    .from("orders")
    .update({ status: "expired" })
    .eq("stripe_checkout_session_id", session.id)
    .eq("status", "pending");

  if (error) {
    throwSupabaseError(error, "webhook expired Checkout update");
  }
}

async function handleAccountUpdated(
  account: Stripe.Account,
  connectedAccountId: string | null | undefined,
): Promise<void> {
  if (!connectedAccountId || account.id !== connectedAccountId) {
    return;
  }

  const supabase = createServiceRoleSupabaseClient();
  const { error } = await supabase
    .from("seller_stripe_accounts")
    .update({
      details_submitted: account.details_submitted,
      charges_enabled: account.charges_enabled,
      payouts_enabled: account.payouts_enabled,
    })
    .eq("stripe_account_id", account.id);

  if (error) {
    throwSupabaseError(error, "webhook connected account update");
  }
}

export const POST = apiHandlerWithoutRouteContext(async (request, responseHeaders) => {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    throw new ApiError(
      400,
      "STRIPE_SIGNATURE_REQUIRED",
      "A Stripe-Signature header is required.",
    );
  }

  assertContentLengthAtMost(request, maximumWebhookBodyBytes);
  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > maximumWebhookBodyBytes) {
    throw new ApiError(
      413,
      "PAYLOAD_TOO_LARGE",
      "The Stripe webhook payload is too large.",
    );
  }

  const stripe = getStripeServerClient();
  const webhookSecret = getStripeWebhookSecret();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      webhookSecret,
    );
  } catch (error) {
    const invalidWebhookInput =
      error instanceof SyntaxError ||
      (error instanceof Error &&
        "type" in error &&
        error.type === "StripeSignatureVerificationError");
    if (!invalidWebhookInput) {
      throw error;
    }

    throw new ApiError(
      400,
      "INVALID_STRIPE_SIGNATURE",
      "The Stripe webhook signature or payload is invalid.",
    );
  }

  switch (event.type) {
    case "checkout.session.completed":
      await handleCheckoutCompleted(event.data.object, event.account);
      break;
    case "checkout.session.expired":
      await handleCheckoutExpired(event.data.object, event.account);
      break;
    case "account.updated":
      await handleAccountUpdated(event.data.object, event.account);
      break;
    default:
      break;
  }

  return jsonResponse({ received: true }, 200, responseHeaders);
});
