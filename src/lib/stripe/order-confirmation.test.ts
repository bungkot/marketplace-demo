import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createServiceRoleSupabaseClientMock, listingQuery, orderQuery } =
  vi.hoisted(() => {
    const orderQuery = {
      select: vi.fn(),
      eq: vi.fn(),
      maybeSingle: vi.fn(),
    };
    const listingQuery = {
      select: vi.fn(),
      eq: vi.fn(),
      maybeSingle: vi.fn(),
    };
    orderQuery.select.mockReturnValue(orderQuery);
    orderQuery.eq.mockReturnValue(orderQuery);
    listingQuery.select.mockReturnValue(listingQuery);
    listingQuery.eq.mockReturnValue(listingQuery);

    const fromMock = vi.fn((table: string) =>
      table === "orders" ? orderQuery : listingQuery,
    );

    return {
      createServiceRoleSupabaseClientMock: vi.fn(() => ({ from: fromMock })),
      listingQuery,
      orderQuery,
    };
  });

vi.mock("@/lib/supabase/admin", () => ({
  createServiceRoleSupabaseClient: createServiceRoleSupabaseClientMock,
}));

import {
  getCheckoutOrderConfirmation,
  parseCheckoutSessionId,
} from "./order-confirmation";

const sessionId = "cs_test_marketplace_session";
const listingId = "550e8400-e29b-41d4-a716-446655440000";

describe("checkout order confirmation", () => {
  beforeEach(() => {
    orderQuery.maybeSingle.mockResolvedValue({
      data: {
        listing_id: listingId,
        status: "paid",
        amount_cents: 1999,
        currency: "usd",
      },
      error: null,
    });
    listingQuery.maybeSingle.mockResolvedValue({
      data: { title: "Vintage film camera" },
      error: null,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("accepts only a single Stripe Checkout Session ID", () => {
    expect(parseCheckoutSessionId(sessionId)).toBe(sessionId);
    expect(parseCheckoutSessionId(["cs_test_one", "cs_test_two"])).toBeNull();
    expect(parseCheckoutSessionId("checkout_pending_internal")).toBeNull();
    expect(parseCheckoutSessionId(`cs_${"x".repeat(253)}`)).toBeNull();
  });

  it("returns only public confirmation details for paid orders", async () => {
    await expect(getCheckoutOrderConfirmation(sessionId)).resolves.toEqual({
      status: "paid",
      amountCents: 1999,
      currency: "usd",
      listingTitle: "Vintage film camera",
    });
    expect(orderQuery.select).toHaveBeenCalledWith(
      "listing_id, status, amount_cents, currency",
    );
    expect(orderQuery.eq).toHaveBeenCalledWith(
      "stripe_checkout_session_id",
      sessionId,
    );
    expect(listingQuery.select).toHaveBeenCalledWith("title");
  });

  it.each(["pending", "expired", "failed", "refunded"] as const)(
    "preserves the %s state from the order record",
    async (status) => {
      orderQuery.maybeSingle.mockResolvedValue({
        data: {
          listing_id: listingId,
          status,
          amount_cents: 1999,
          currency: "usd",
        },
        error: null,
      });

      await expect(getCheckoutOrderConfirmation(sessionId)).resolves.toEqual({
        status,
      });
      expect(listingQuery.select).not.toHaveBeenCalled();
    },
  );

  it("does not confirm a session that has no matching order", async () => {
    orderQuery.maybeSingle.mockResolvedValue({ data: null, error: null });

    await expect(getCheckoutOrderConfirmation(sessionId)).resolves.toEqual({
      status: "unavailable",
    });
    expect(listingQuery.select).not.toHaveBeenCalled();
  });
});
