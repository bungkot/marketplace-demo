import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BuyNowButton } from "./buy-now-button";

describe("BuyNowButton", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows Buy Now only when the server reports checkout availability", async () => {
    vi.mocked(fetch).mockResolvedValue(
      Response.json({ data: { available: true } }),
    );

    render(
      <BuyNowButton listingId="550e8400-e29b-41d4-a716-446655440000" />,
    );

    expect(await screen.findByRole("button", { name: "Buy Now" }))
      .toBeInTheDocument();
  });

  it("keeps unavailable listings out of Checkout and exposes request errors", async () => {
    vi.mocked(fetch).mockResolvedValue(
      Response.json({ data: { available: false } }),
    );
    const { rerender } = render(
      <BuyNowButton listingId="550e8400-e29b-41d4-a716-446655440000" />,
    );

    expect(await screen.findByText("Checkout is not available for this listing yet."))
      .toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Buy Now" }))
      .not.toBeInTheDocument();

    vi.mocked(fetch).mockResolvedValue(
      Response.json(
        { error: { code: "SERVICE_ERROR", message: "Checkout unavailable." } },
        { status: 502 },
      ),
    );
    rerender(
      <BuyNowButton listingId="550e8400-e29b-41d4-a716-446655440001" />,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Checkout unavailable.",
    );
  });

  it("posts only the listing ID and reports checkout API failures", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(Response.json({ data: { available: true } }))
      .mockResolvedValueOnce(
        Response.json(
          { error: { code: "SELLER_NOT_READY", message: "Seller not ready." } },
          { status: 409 },
        ),
      );
    const user = userEvent.setup();
    const listingId = "550e8400-e29b-41d4-a716-446655440000";

    render(<BuyNowButton listingId={listingId} />);
    await user.click(await screen.findByRole("button", { name: "Buy Now" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Seller not ready.",
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/stripe/checkout",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ listingId }),
      }),
    );
  });
});
