import { ApiError } from "@/lib/api/http";

export const CHECKOUT_CURRENCY = "usd";

export type CheckoutAmounts = {
  amountCents: number;
  platformFeeAmount: number;
};

export function getCheckoutAmounts(price: number): CheckoutAmounts {
  if (!Number.isFinite(price) || price <= 0) {
    throw new ApiError(
      409,
      "LISTING_NOT_PURCHASABLE",
      "This listing is not available for purchase.",
    );
  }

  const amountCents = Math.round((price + Number.EPSILON) * 100);
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    throw new ApiError(
      409,
      "LISTING_NOT_PURCHASABLE",
      "This listing has an unsupported price.",
    );
  }

  return {
    amountCents,
    platformFeeAmount: Math.round(amountCents * 0.1),
  };
}
