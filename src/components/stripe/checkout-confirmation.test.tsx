import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import CheckoutSuccessError from "@/app/checkout/success/error";
import { CheckoutConfirmation } from "./checkout-confirmation";

describe("CheckoutConfirmation", () => {
  it("shows a verified paid order and public amount details", () => {
    render(
      <CheckoutConfirmation
        confirmation={{
          status: "paid",
          amountCents: 1999,
          currency: "usd",
          listingTitle: "Vintage film camera",
        }}
        sessionId="cs_test_marketplace_session"
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Payment confirmed" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Vintage film camera")).toBeInTheDocument();
    expect(screen.getByText("$19.99")).toBeInTheDocument();
    expect(screen.queryByText("cs_test_marketplace_session"))
      .not.toBeInTheDocument();
  });

  it("distinguishes pending payment and provides a status refresh", () => {
    render(
      <CheckoutConfirmation
        confirmation={{ status: "pending" }}
        sessionId="cs_test_marketplace_session"
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Payment is processing" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "We’re waiting for Stripe to confirm this payment.",
    );
    expect(
      screen.getByRole("button", { name: "Refresh payment status" }),
    ).toBeInTheDocument();
  });

  it("shows checkout failures as accessible alerts", () => {
    render(
      <CheckoutConfirmation
        confirmation={{ status: "failed" }}
        sessionId="cs_test_marketplace_session"
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Marketplace could not confirm this order.",
    );
  });

  it("does not show purchase details for an unverified session", () => {
    render(
      <CheckoutConfirmation
        confirmation={{ status: "unavailable" }}
        sessionId={null}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "There’s no matching Marketplace order for this link.",
    );
    expect(screen.queryByText("$19.99")).not.toBeInTheDocument();
  });

  it("shows a safe, accessible retry state when order lookup fails", async () => {
    const user = userEvent.setup();
    const reset = vi.fn();

    render(
      <CheckoutSuccessError
        error={new Error("private service details")}
        reset={reset}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Payment status is temporarily unavailable.",
    );
    expect(screen.queryByText("private service details"))
      .not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledOnce();
  });
});
