import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requestApiMock } = vi.hoisted(() => ({
  requestApiMock: vi.fn(),
}));

vi.mock("@/lib/api/client", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/api/client")>();
  return { ...actual, requestApi: requestApiMock };
});

import { StripeConnectForm } from "./connect-form";

const sellerEmailStorageKey = "marketplace.stripe.seller-email";

describe("Stripe seller onboarding form", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    requestApiMock.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("starts onboarding and preserves only the seller email for the return flow", async () => {
    requestApiMock.mockResolvedValue({
      data: {
        status: "incomplete",
        onboardingUrl: "https://connect.stripe.com/setup/test-link",
      },
    });
    const user = userEvent.setup();
    render(<StripeConnectForm callbackState={null} />);

    await user.type(
      screen.getByLabelText("Email used on your listing"),
      "Seller@Example.com",
    );
    await user.click(screen.getByRole("button", { name: "Connect with Stripe" }));

    expect(
      await screen.findByRole("link", { name: /Continue to Stripe/ }),
    ).toHaveAttribute("href", "https://connect.stripe.com/setup/test-link");
    expect(window.sessionStorage.getItem(sellerEmailStorageKey)).toBe(
      "seller@example.com",
    );
    expect(requestApiMock).toHaveBeenCalledWith(
      "/api/stripe/connect",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ email: "Seller@Example.com" }),
      }),
    );
  });

  it("refreshes Stripe state on return and keeps an incomplete account incomplete", async () => {
    window.sessionStorage.setItem(
      sellerEmailStorageKey,
      "seller@example.com",
    );
    requestApiMock.mockResolvedValue({ data: { status: "incomplete" } });
    render(<StripeConnectForm callbackState="return" />);

    expect(await screen.findByText("Setup incomplete")).toBeInTheDocument();
    expect(requestApiMock).toHaveBeenCalledWith(
      "/api/stripe/connect/refresh",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ email: "seller@example.com" }),
      }),
    );
    expect(
      screen.queryByText("Payout setup complete"),
    ).not.toBeInTheDocument();
  });

  it("clears the temporary email when server-verified readiness is complete", async () => {
    window.sessionStorage.setItem(
      sellerEmailStorageKey,
      "seller@example.com",
    );
    requestApiMock.mockResolvedValue({ data: { status: "complete" } });
    render(<StripeConnectForm callbackState="refresh" />);

    expect(
      await screen.findByText("Payout setup complete"),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(window.sessionStorage.getItem(sellerEmailStorageKey)).toBeNull();
    });
  });
});
