import { throwSupabaseError } from "@/lib/api/http";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";

const checkoutSessionIdPattern = /^cs_[A-Za-z0-9_]{1,252}$/;

export type CheckoutOrderConfirmation =
  | {
      status: "paid";
      amountCents: number;
      currency: string;
      listingTitle: string | null;
    }
  | {
      status: "pending" | "expired" | "failed" | "refunded" | "unavailable";
    };

export function parseCheckoutSessionId(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    value.length > 255 ||
    !checkoutSessionIdPattern.test(value)
  ) {
    return null;
  }

  return value;
}

export async function getCheckoutOrderConfirmation(
  sessionId: string,
): Promise<CheckoutOrderConfirmation> {
  const supabase = createServiceRoleSupabaseClient();
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("listing_id, status, amount_cents, currency")
    .eq("stripe_checkout_session_id", sessionId)
    .maybeSingle();

  if (orderError) {
    throwSupabaseError(orderError, "checkout confirmation order lookup");
  }
  if (!order) {
    return { status: "unavailable" };
  }
  if (order.status !== "paid") {
    return { status: order.status };
  }

  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select("title")
    .eq("id", order.listing_id)
    .maybeSingle();

  if (listingError) {
    throwSupabaseError(listingError, "checkout confirmation listing lookup");
  }

  return {
    status: "paid",
    amountCents: order.amount_cents,
    currency: order.currency,
    listingTitle: listing?.title ?? null,
  };
}
