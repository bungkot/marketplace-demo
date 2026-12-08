import type { SupabaseClient } from "@supabase/supabase-js";
import type Stripe from "stripe";
import { ApiError, throwSupabaseError } from "@/lib/api/http";
import type { Database } from "@/lib/database.types";
import { getStripeAccountReadiness } from "@/lib/stripe/server";

type ServiceRoleSupabaseClient = SupabaseClient<Database>;

export async function assertSellerHasListing(
  supabase: ServiceRoleSupabaseClient,
  sellerEmail: string,
): Promise<void> {
  const { data, error } = await supabase
    .from("listings")
    .select("id")
    .eq("seller_email", sellerEmail)
    .limit(1)
    .maybeSingle();

  if (error) {
    throwSupabaseError(error, "seller listing lookup");
  }
  if (!data) {
    throw new ApiError(
      404,
      "SELLER_LISTING_NOT_FOUND",
      "No marketplace listing was found for this email.",
    );
  }
}

export async function getStoredStripeAccount(
  supabase: ServiceRoleSupabaseClient,
  sellerEmail: string,
): Promise<{ stripeAccountId: string } | null> {
  const { data, error } = await supabase
    .from("seller_stripe_accounts")
    .select("stripe_account_id")
    .eq("seller_email", sellerEmail)
    .maybeSingle();

  if (error) {
    throwSupabaseError(error, "seller Stripe account lookup");
  }

  return data ? { stripeAccountId: data.stripe_account_id } : null;
}

export async function persistStripeAccount(
  supabase: ServiceRoleSupabaseClient,
  sellerEmail: string,
  account: Stripe.Account,
): Promise<void> {
  const readiness = getStripeAccountReadiness(account);
  const { error } = await supabase.from("seller_stripe_accounts").upsert(
    {
      seller_email: sellerEmail,
      stripe_account_id: account.id,
      details_submitted: readiness.detailsSubmitted,
      charges_enabled: readiness.chargesEnabled,
      payouts_enabled: readiness.payoutsEnabled,
    },
    { onConflict: "seller_email" },
  );

  if (error) {
    throwSupabaseError(error, "seller Stripe account save");
  }
}
