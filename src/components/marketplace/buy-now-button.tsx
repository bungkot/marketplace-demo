"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage, requestApi } from "@/lib/api/client";

type BuyNowButtonProps = {
  listingId: string;
};

type Availability = "checking" | "ready" | "unavailable" | "error";

type AvailabilityResponse = {
  data: { available: boolean };
};

type CheckoutResponse = {
  data: { checkoutUrl: string };
};

function getSecureCheckoutUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Stripe returned an invalid checkout link.");
  }

  if (
    url.protocol !== "https:" ||
    url.hostname !== "checkout.stripe.com" ||
    url.username ||
    url.password
  ) {
    throw new Error("Stripe returned an invalid checkout link.");
  }

  return url.toString();
}

export function BuyNowButton({ listingId }: BuyNowButtonProps) {
  const [availability, setAvailability] = useState<Availability>("checking");
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [isStartingCheckout, setIsStartingCheckout] = useState(false);
  const [retryNumber, setRetryNumber] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function checkAvailability() {
      try {
        const { data } = await requestApi<AvailabilityResponse>(
          `/api/stripe/checkout/availability?listingId=${encodeURIComponent(listingId)}`,
          { signal: controller.signal },
        );
        if (typeof data.available !== "boolean") {
          throw new Error("The server returned an invalid availability response.");
        }

        setAvailability(data.available ? "ready" : "unavailable");
        setAvailabilityError(null);
      } catch (requestError) {
        if (controller.signal.aborted) {
          return;
        }

        setAvailability("error");
        setAvailabilityError(getApiErrorMessage(requestError));
      }
    }

    void checkAvailability();
    return () => controller.abort();
  }, [listingId, retryNumber]);

  async function startCheckout() {
    setIsStartingCheckout(true);
    setCheckoutError(null);

    try {
      const { data } = await requestApi<CheckoutResponse>(
        "/api/stripe/checkout",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ listingId }),
        },
      );
      if (typeof data.checkoutUrl !== "string") {
        throw new Error("The server did not return a checkout link.");
      }

      window.location.assign(getSecureCheckoutUrl(data.checkoutUrl));
    } catch (requestError) {
      setCheckoutError(getApiErrorMessage(requestError));
      setIsStartingCheckout(false);
    }
  }

  return (
    <section
      aria-label="Purchase this listing"
      className="flex flex-col items-start gap-3 border-t border-border/70 pt-5"
    >
      {availability === "checking" ? (
        <p role="status" className="text-sm text-muted-foreground">
          Checking payment availability…
        </p>
      ) : null}
      {availability === "unavailable" ? (
        <p role="status" className="flex items-center gap-2 text-sm">
          <Badge variant="secondary">Unavailable</Badge>
          Checkout is not available for this listing yet.
        </p>
      ) : null}
      {availability === "error" ? (
        <div className="flex flex-col items-start gap-2">
          <p role="alert" className="text-sm text-destructive">
            {availabilityError}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setAvailability("checking");
              setAvailabilityError(null);
              setRetryNumber((current) => current + 1);
            }}
          >
            Retry availability
          </Button>
        </div>
      ) : null}
      {availability === "ready" ? (
        <Button
          type="button"
          size="lg"
          disabled={isStartingCheckout}
          onClick={startCheckout}
        >
          {isStartingCheckout ? "Opening secure checkout…" : "Buy Now"}
        </Button>
      ) : null}
      {checkoutError ? (
        <p role="alert" className="text-sm text-destructive">
          {checkoutError}
        </p>
      ) : null}
    </section>
  );
}
