import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  accountQuery,
  checkoutUrlsMock,
  createServiceRoleSupabaseClientMock,
  listingQuery,
  orderLookupQuery,
  orderWriteQuery,
  stripeClient,
} = vi.hoisted(() => {
  const listingQuery = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
  };
  const accountQuery = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
    upsert: vi.fn(),
  };
  const orderLookupQuery = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
  };
  const orderWriteQuery = {
    insert: vi.fn(),
    update: vi.fn(),
  };
  const orderUpdateQuery = {
    eq: vi.fn(),
    select: vi.fn(),
    maybeSingle: vi.fn(),
  };
  listingQuery.select.mockReturnValue(listingQuery);
  listingQuery.eq.mockReturnValue(listingQuery);
  accountQuery.select.mockReturnValue(accountQuery);
  accountQuery.eq.mockReturnValue(accountQuery);
  orderLookupQuery.select.mockReturnValue(orderLookupQuery);
  orderLookupQuery.eq.mockReturnValue(orderLookupQuery);
  orderUpdateQuery.eq.mockReturnValue(orderUpdateQuery);
  orderUpdateQuery.select.mockReturnValue(orderUpdateQuery);
  orderUpdateQuery.maybeSingle.mockResolvedValue({
    data: { id: "order-id" },
    error: null,
  });
  orderWriteQuery.update.mockReturnValue(orderUpdateQuery);

  const fromMock = vi.fn((table: string) => {
    if (table === "listings") {
      return listingQuery;
    }
    if (table === "seller_stripe_accounts") {
      return accountQuery;
    }
    return {
      select: orderLookupQuery.select,
      insert: orderWriteQuery.insert,
      update: orderWriteQuery.update,
    };
  });
  const stripeClient = {
    accounts: { retrieve: vi.fn() },
    checkout: {
      sessions: {
        create: vi.fn(),
        retrieve: vi.fn(),
        expire: vi.fn(),
      },
    },
  };

  return {
    accountQuery,
    checkoutUrlsMock: vi.fn(),
    createServiceRoleSupabaseClientMock: vi.fn(() => ({ from: fromMock })),
    listingQuery,
    orderLookupQuery,
    orderWriteQuery,
    stripeClient,
  };
});

vi.mock("@/lib/supabase/admin", () => ({
  createServiceRoleSupabaseClient: createServiceRoleSupabaseClientMock,
}));

vi.mock("@/lib/stripe/server", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/stripe/server")>();
  return {
    ...actual,
    getStripeCheckoutUrls: checkoutUrlsMock,
    getStripeServerClient: vi.fn(() => stripeClient),
  };
});

import { POST } from "./route";

const listing = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  title: "Vintage film camera",
  price: 19.99,
  seller_email: "seller@example.com",
  status: "active",
};

const readyAccount = {
  id: "acct_private_test",
  object: "account",
  details_submitted: true,
  charges_enabled: true,
  payouts_enabled: true,
};

function checkoutRequest(body: unknown) {
  return new Request("https://marketplace.test/api/stripe/checkout", {
    method: "POST",
    headers: {
      origin: "https://marketplace.test",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/stripe/checkout", () => {
  beforeEach(() => {
    listingQuery.maybeSingle.mockResolvedValue({ data: listing, error: null });
    accountQuery.maybeSingle.mockResolvedValue({
      data: { stripe_account_id: "acct_private_test" },
      error: null,
    });
    accountQuery.upsert.mockResolvedValue({ error: null });
    orderLookupQuery.maybeSingle.mockResolvedValue({ data: null, error: null });
    orderWriteQuery.insert.mockResolvedValue({ error: null });
    stripeClient.accounts.retrieve.mockResolvedValue(readyAccount);
    stripeClient.checkout.sessions.create.mockResolvedValue({
      id: "cs_private_test",
      url: "https://checkout.stripe.com/c/pay/test-session",
    });
    stripeClient.checkout.sessions.retrieve.mockResolvedValue({
      id: "cs_existing_test",
      url: "https://checkout.stripe.com/c/pay/existing",
      status: "open",
    });
    stripeClient.checkout.sessions.expire.mockResolvedValue({
      status: "expired",
    });
    checkoutUrlsMock.mockReturnValue({
      successUrl:
        "https://marketplace.test/checkout/success?session_id={CHECKOUT_SESSION_ID}",
      cancelUrl: `https://marketplace.test/item/${listing.id}?checkout=cancel`,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("rejects malformed or over-posted input before service calls", async () => {
    const malformedResponse = await POST(
      checkoutRequest({ listingId: "not-a-uuid" }),
    );
    const overPostedResponse = await POST(
      checkoutRequest({ listingId: listing.id, amount: 1 }),
    );

    expect(malformedResponse.status).toBe(400);
    expect(overPostedResponse.status).toBe(400);
    expect(createServiceRoleSupabaseClientMock).not.toHaveBeenCalled();
    expect(stripeClient.checkout.sessions.create).not.toHaveBeenCalled();
  });

  it("rejects missing and inactive listings before opening Checkout", async () => {
    listingQuery.maybeSingle.mockResolvedValueOnce({
      data: null,
      error: null,
    });
    const missingResponse = await POST(
      checkoutRequest({ listingId: listing.id }),
    );
    expect(missingResponse.status).toBe(404);

    listingQuery.maybeSingle.mockResolvedValue({ data: { ...listing, status: "sold" }, error: null });
    const soldResponse = await POST(
      checkoutRequest({ listingId: listing.id }),
    );

    expect(soldResponse.status).toBe(409);
    expect(stripeClient.accounts.retrieve).not.toHaveBeenCalled();
    expect(stripeClient.checkout.sessions.create).not.toHaveBeenCalled();
  });

  it("rejects sellers without an onboarded account", async () => {
    accountQuery.maybeSingle.mockResolvedValue({ data: null, error: null });

    const response = await POST(checkoutRequest({ listingId: listing.id }));

    expect(response.status).toBe(409);
    expect(stripeClient.accounts.retrieve).not.toHaveBeenCalled();
    expect(stripeClient.checkout.sessions.create).not.toHaveBeenCalled();
  });

  it("rejects a connected account that is no longer ready", async () => {
    stripeClient.accounts.retrieve.mockResolvedValue({
      ...readyAccount,
      payouts_enabled: false,
    });

    const response = await POST(checkoutRequest({ listingId: listing.id }));

    expect(response.status).toBe(409);
    expect(accountQuery.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        details_submitted: true,
        charges_enabled: true,
        payouts_enabled: false,
      }),
      { onConflict: "seller_email" },
    );
    expect(stripeClient.checkout.sessions.create).not.toHaveBeenCalled();
  });

  it("uses only server listing data for a direct charge and stores a pending order", async () => {
    const response = await POST(checkoutRequest({ listingId: listing.id }));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(stripeClient.accounts.retrieve).toHaveBeenCalledWith(
      "acct_private_test",
    );
    expect(stripeClient.checkout.sessions.create).toHaveBeenCalledWith(
      {
        mode: "payment",
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: { name: "Vintage film camera" },
              unit_amount: 1999,
            },
            quantity: 1,
          },
        ],
        payment_intent_data: { application_fee_amount: 200 },
        client_reference_id: listing.id,
        success_url:
          "https://marketplace.test/checkout/success?session_id={CHECKOUT_SESSION_ID}",
        cancel_url: `https://marketplace.test/item/${listing.id}?checkout=cancel`,
      },
      expect.objectContaining({
        stripeAccount: "acct_private_test",
        idempotencyKey: expect.stringMatching(/^listing-checkout-/),
      }),
    );
    expect(orderWriteQuery.insert).toHaveBeenCalledWith(
      expect.objectContaining({
      listing_id: listing.id,
      seller_email: "seller@example.com",
      stripe_checkout_session_id: expect.stringMatching(/^checkout_pending_/),
      amount_cents: 1999,
      currency: "usd",
      platform_fee_amount: 200,
      }),
    );
    expect(orderWriteQuery.insert.mock.invocationCallOrder[0]).toBeLessThan(
      stripeClient.checkout.sessions.create.mock.invocationCallOrder[0],
    );
    expect(orderWriteQuery.update).toHaveBeenCalledWith({
      stripe_checkout_session_id: "cs_private_test",
    });
    expect(payload).toEqual({
      data: {
        checkoutUrl: "https://checkout.stripe.com/c/pay/test-session",
      },
    });
    expect(JSON.stringify(payload)).not.toContain("acct_private_test");
    expect(JSON.stringify(payload)).not.toContain("cs_private_test");
  });

  it("reuses an open pending session and does not create another", async () => {
    orderLookupQuery.maybeSingle.mockResolvedValue({
      data: {
        seller_email: "seller@example.com",
        stripe_checkout_session_id: "cs_existing_test",
        amount_cents: 1999,
      },
      error: null,
    });

    const response = await POST(checkoutRequest({ listingId: listing.id }));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(stripeClient.checkout.sessions.retrieve).toHaveBeenCalledWith(
      "cs_existing_test",
      {},
      { stripeAccount: "acct_private_test" },
    );
    expect(stripeClient.checkout.sessions.create).not.toHaveBeenCalled();
    expect(payload).toEqual({
      data: { checkoutUrl: "https://checkout.stripe.com/c/pay/existing" },
    });
  });

  it("rechecks the listing status after Stripe readiness and before creating Checkout", async () => {
    listingQuery.maybeSingle
      .mockResolvedValueOnce({ data: listing, error: null })
      .mockResolvedValueOnce({ data: { ...listing, status: "sold" }, error: null });

    const response = await POST(checkoutRequest({ listingId: listing.id }));

    expect(response.status).toBe(409);
    expect(stripeClient.checkout.sessions.create).not.toHaveBeenCalled();
    expect(orderWriteQuery.insert).not.toHaveBeenCalled();
  });

  it("rejects a second open order when the database enforces one pending checkout", async () => {
    orderWriteQuery.insert.mockResolvedValue({
      error: { code: "23505" },
    });

    const response = await POST(checkoutRequest({ listingId: listing.id }));

    expect(response.status).toBe(409);
    expect(stripeClient.checkout.sessions.create).not.toHaveBeenCalled();
    expect(await response.json()).toMatchObject({
      error: { code: "CHECKOUT_IN_PROGRESS" },
    });
  });

  it("releases the pending reservation if Stripe cannot create a session", async () => {
    orderWriteQuery.insert.mockResolvedValue({ error: null });
    stripeClient.checkout.sessions.create.mockRejectedValue(
      new Error("Stripe request failed"),
    );

    const response = await POST(checkoutRequest({ listingId: listing.id }));

    expect(response.status).toBe(502);
    expect(orderWriteQuery.update).toHaveBeenCalledWith({ status: "failed" });
  });
});
