import Stripe from "stripe";
import { ApiError } from "@/lib/api/http";

let stripeClient: Stripe | undefined;

export type StripeAccountReadiness = {
  detailsSubmitted: boolean;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
};

export function getStripeServerClient(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new ApiError(
      503,
      "STRIPE_NOT_CONFIGURED",
      "Stripe is not configured for seller onboarding.",
    );
  }

  stripeClient ??= new Stripe(secretKey);
  return stripeClient;
}

export function getStripeWebhookSecret(): string {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new ApiError(
      503,
      "STRIPE_WEBHOOK_NOT_CONFIGURED",
      "Stripe webhook verification is not configured.",
    );
  }

  return webhookSecret;
}

export function getStripeOnboardingUrls(): {
  returnUrl: string;
  refreshUrl: string;
} {
  const origin = getStripeAppOrigin();
  return {
    returnUrl: new URL("/settings/stripe?stripe=return", origin).toString(),
    refreshUrl: new URL("/settings/stripe?stripe=refresh", origin).toString(),
  };
}

export function getStripeCheckoutUrls(listingId: string): {
  successUrl: string;
  cancelUrl: string;
} {
  const origin = getStripeAppOrigin();
  return {
    successUrl: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: new URL(
      `/item/${encodeURIComponent(listingId)}?checkout=cancel`,
      origin,
    ).toString(),
  };
}

function getStripeAppOrigin(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!configuredUrl) {
    throw new ApiError(
      503,
      "APP_URL_NOT_CONFIGURED",
      "The public application URL is not configured.",
    );
  }

  let appUrl: URL;
  try {
    appUrl = new URL(configuredUrl);
  } catch {
    throw new ApiError(
      503,
      "APP_URL_NOT_CONFIGURED",
      "The public application URL must be a valid origin.",
    );
  }

  const isLoopback =
    appUrl.hostname === "localhost" ||
    appUrl.hostname === "127.0.0.1" ||
    appUrl.hostname === "[::1]";
  const allowsLocalHttp =
    process.env.NODE_ENV !== "production" &&
    isLoopback &&
    appUrl.protocol === "http:";

  if (
    (appUrl.protocol !== "https:" && !allowsLocalHttp) ||
    appUrl.username ||
    appUrl.password ||
    appUrl.pathname !== "/" ||
    appUrl.search ||
    appUrl.hash
  ) {
    throw new ApiError(
      503,
      "APP_URL_NOT_CONFIGURED",
      "Configure NEXT_PUBLIC_APP_URL as a public HTTPS origin.",
    );
  }

  return appUrl.origin;
}

export function getStripeAccountReadiness(
  account: Pick<
    Stripe.Account,
    "details_submitted" | "charges_enabled" | "payouts_enabled"
  >,
): StripeAccountReadiness {
  return {
    detailsSubmitted: account.details_submitted,
    chargesEnabled: account.charges_enabled,
    payoutsEnabled: account.payouts_enabled,
  };
}

export function isStripeAccountReady(
  readiness: StripeAccountReadiness,
): boolean {
  return (
    readiness.detailsSubmitted &&
    readiness.chargesEnabled &&
    readiness.payoutsEnabled
  );
}

export async function stripeRequest<T>(
  operation: string,
  request: () => Promise<T>,
): Promise<T> {
  try {
    return await request();
  } catch (error) {
    const errorType =
      typeof error === "object" &&
      error !== null &&
      "type" in error &&
      typeof error.type === "string"
        ? error.type
        : "unknown";
    console.error("Stripe Connect request failed", { operation, errorType });
    throw new ApiError(
      502,
      "STRIPE_CONNECT_FAILED",
      "Stripe could not complete the seller setup request. Please try again.",
    );
  }
}
