import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getStripeOnboardingUrls,
  isStripeAccountReady,
} from "@/lib/stripe/server";

describe("Stripe server configuration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("builds fixed callbacks from the configured HTTPS origin", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://marketplace.example");
    vi.stubEnv("NODE_ENV", "production");

    expect(getStripeOnboardingUrls()).toEqual({
      returnUrl:
        "https://marketplace.example/settings/stripe?stripe=return",
      refreshUrl:
        "https://marketplace.example/settings/stripe?stripe=refresh",
    });
  });

  it("allows localhost HTTP only outside production and rejects URL paths", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
    vi.stubEnv("NODE_ENV", "development");
    expect(getStripeOnboardingUrls().returnUrl).toBe(
      "http://localhost:3000/settings/stripe?stripe=return",
    );

    vi.stubEnv("NODE_ENV", "production");
    expect(() => getStripeOnboardingUrls()).toThrow(
      "Configure NEXT_PUBLIC_APP_URL as a public HTTPS origin.",
    );

    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://marketplace.example/untrusted");
    expect(() => getStripeOnboardingUrls()).toThrow(
      "Configure NEXT_PUBLIC_APP_URL as a public HTTPS origin.",
    );
  });

  it("requires details, charge, and payout readiness together", () => {
    expect(
      isStripeAccountReady({
        detailsSubmitted: true,
        chargesEnabled: true,
        payoutsEnabled: true,
      }),
    ).toBe(true);
    expect(
      isStripeAccountReady({
        detailsSubmitted: true,
        chargesEnabled: true,
        payoutsEnabled: false,
      }),
    ).toBe(false);
  });
});
