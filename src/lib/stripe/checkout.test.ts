import { describe, expect, it } from "vitest";
import { getCheckoutAmounts } from "@/lib/stripe/checkout";

describe("Stripe checkout amounts", () => {
  it("converts the server listing price to cents and rounds the 10% fee", () => {
    expect(getCheckoutAmounts(19.99)).toEqual({
      amountCents: 1999,
      platformFeeAmount: 200,
    });
    expect(getCheckoutAmounts(5.05)).toEqual({
      amountCents: 505,
      platformFeeAmount: 51,
    });
  });

  it("rejects free, invalid, and unsupported prices", () => {
    expect(() => getCheckoutAmounts(0)).toThrow(
      "This listing is not available for purchase.",
    );
    expect(() => getCheckoutAmounts(Number.NaN)).toThrow(
      "This listing is not available for purchase.",
    );
    expect(() => getCheckoutAmounts(Number.MAX_VALUE)).toThrow(
      "This listing has an unsupported price.",
    );
  });
});
