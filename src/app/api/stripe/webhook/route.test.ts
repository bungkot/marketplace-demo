import Stripe from "stripe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  accountLookupQuery,
  accountUpdateQuery,
  createServiceRoleSupabaseClientMock,
  orderLookupQuery,
  orderUpdateQuery,
  rpcMock,
} = vi.hoisted(() => {
  const orderLookupQuery = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
    update: vi.fn(),
  };
  const accountLookupQuery = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
    update: vi.fn(),
  };
  const orderUpdateQuery = {
    update: vi.fn(),
    eq: vi.fn(),
  };
  const accountUpdateQuery = {
    update: vi.fn(),
    eq: vi.fn(),
  };
  orderLookupQuery.select.mockReturnValue(orderLookupQuery);
  orderLookupQuery.eq.mockReturnValue(orderLookupQuery);
  accountLookupQuery.select.mockReturnValue(accountLookupQuery);
  accountLookupQuery.eq.mockReturnValue(accountLookupQuery);
  orderUpdateQuery.update.mockReturnValue(orderUpdateQuery);
  orderUpdateQuery.eq.mockReturnValue(orderUpdateQuery);
  accountUpdateQuery.update.mockReturnValue(accountUpdateQuery);
  accountUpdateQuery.eq.mockReturnValue(accountUpdateQuery);
  orderLookupQuery.update.mockImplementation((values) => {
    orderUpdateQuery.update(values);
    return orderUpdateQuery;
  });
  accountLookupQuery.update.mockImplementation((values) => {
    accountUpdateQuery.update(values);
    return accountUpdateQuery;
  });

  const fromMock = vi.fn((table: string) =>
    table === "orders" ? orderLookupQuery : accountLookupQuery,
  );
  const rpcMock = vi.fn();

  return {
    accountLookupQuery,
    accountUpdateQuery,
    createServiceRoleSupabaseClientMock: vi.fn(() => ({
      from: fromMock,
      rpc: rpcMock,
    })),
    orderLookupQuery,
    orderUpdateQuery,
    rpcMock,
  };
});

vi.mock("@/lib/supabase/admin", () => ({
  createServiceRoleSupabaseClient: createServiceRoleSupabaseClientMock,
}));

import { POST } from "./route";

const listingId = "550e8400-e29b-41d4-a716-446655440000";
const sessionId = "cs_test_marketplace";
const paymentIntentId = "pi_test_marketplace";
const connectedAccountId = "acct_marketplace";
const webhookSecret = "whsec_webhook_unit_test";
const testStripe = new Stripe("sk_test_webhook_unit_test");

const order = {
  listing_id: listingId,
  seller_email: "seller@example.com",
  amount_cents: 1999,
  currency: "usd",
};

function session(overrides: Record<string, unknown> = {}) {
  return {
    id: sessionId,
    object: "checkout.session",
    mode: "payment",
    client_reference_id: listingId,
    amount_total: 1999,
    currency: "usd",
    payment_status: "paid",
    payment_intent: paymentIntentId,
    ...overrides,
  };
}

function event(type: string, object: unknown) {
  return {
    id: "evt_marketplace_test",
    object: "event",
    api_version: null,
    created: 1_765_000_000,
    data: { object },
    livemode: false,
    pending_webhooks: 1,
    request: null,
    type,
    account: connectedAccountId,
  };
}

function webhookRequest(
  payload: unknown,
  secret = webhookSecret,
  signatureOverride?: string,
) {
  const body = JSON.stringify(payload);
  const signature =
    signatureOverride ??
    testStripe.webhooks.generateTestHeaderString({
      payload: body,
      secret,
    });

  return new Request("https://marketplace.test/api/stripe/webhook", {
    method: "POST",
    headers: { "stripe-signature": signature },
    body,
  });
}

describe("POST /api/stripe/webhook", () => {
  beforeEach(() => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_webhook_unit_test");
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", webhookSecret);
    orderLookupQuery.maybeSingle.mockResolvedValue({
      data: order,
      error: null,
    });
    accountLookupQuery.maybeSingle.mockResolvedValue({
      data: { stripe_account_id: connectedAccountId },
      error: null,
    });
    rpcMock.mockResolvedValue({ data: true, error: null });
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it("rejects a missing signature before accessing payment data", async () => {
    const response = await POST(
      new Request("https://marketplace.test/api/stripe/webhook", {
        method: "POST",
        body: JSON.stringify(event("checkout.session.completed", session())),
      }),
    );

    expect(response.status).toBe(400);
    expect(createServiceRoleSupabaseClientMock).not.toHaveBeenCalled();
  });

  it("rejects an invalid signature before accessing payment data", async () => {
    const response = await POST(
      webhookRequest(
        event("checkout.session.completed", session()),
        "whsec_another_application",
      ),
    );

    expect(response.status).toBe(400);
    expect(createServiceRoleSupabaseClientMock).not.toHaveBeenCalled();
  });

  it("reports missing webhook configuration separately from signature failures", async () => {
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "");

    const response = await POST(
      webhookRequest(event("checkout.session.completed", session())),
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      error: { code: "STRIPE_WEBHOOK_NOT_CONFIGURED" },
    });
    expect(createServiceRoleSupabaseClientMock).not.toHaveBeenCalled();
  });

  it("fulfills a paid session through the atomic RPC and safely accepts replay", async () => {
    const payload = event("checkout.session.completed", session());

    const firstResponse = await POST(webhookRequest(payload));
    const replayResponse = await POST(webhookRequest(payload));

    expect(firstResponse.status).toBe(200);
    expect(replayResponse.status).toBe(200);
    expect(rpcMock).toHaveBeenCalledTimes(2);
    expect(rpcMock).toHaveBeenNthCalledWith(1, "complete_marketplace_order", {
      p_checkout_session_id: sessionId,
      p_payment_intent_id: paymentIntentId,
    });
    expect(orderUpdateQuery.update).not.toHaveBeenCalled();
  });

  it("does not fulfill unpaid or mismatched sessions", async () => {
    const unpaidResponse = await POST(
      webhookRequest(
        event(
          "checkout.session.completed",
          session({ payment_status: "unpaid" }),
        ),
      ),
    );
    expect(unpaidResponse.status).toBe(200);
    expect(createServiceRoleSupabaseClientMock).not.toHaveBeenCalled();

    const mismatchResponse = await POST(
      webhookRequest(
        event("checkout.session.completed", session({ amount_total: 100 })),
      ),
    );

    expect(mismatchResponse.status).toBe(500);
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("expires only a matching pending order", async () => {
    const response = await POST(
      webhookRequest(
        event(
          "checkout.session.expired",
          session({ payment_status: "unpaid" }),
        ),
      ),
    );

    expect(response.status).toBe(200);
    expect(orderUpdateQuery.update).toHaveBeenCalledWith({
      status: "expired",
    });
    expect(orderUpdateQuery.eq).toHaveBeenNthCalledWith(
      1,
      "stripe_checkout_session_id",
      sessionId,
    );
    expect(orderUpdateQuery.eq).toHaveBeenNthCalledWith(2, "status", "pending");
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("acknowledges paid events for unknown orders", async () => {
    orderLookupQuery.maybeSingle.mockResolvedValue({
      data: null,
      error: null,
    });

    const response = await POST(
      webhookRequest(event("checkout.session.completed", session())),
    );

    expect(response.status).toBe(200);
    expect(accountLookupQuery.maybeSingle).not.toHaveBeenCalled();
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("does not fulfill sessions from a different connected account", async () => {
    accountLookupQuery.maybeSingle.mockResolvedValue({
      data: { stripe_account_id: "acct_other_seller" },
      error: null,
    });

    const response = await POST(
      webhookRequest(event("checkout.session.completed", session())),
    );

    expect(response.status).toBe(200);
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("updates only a known connected account from account.updated", async () => {
    const response = await POST(
      webhookRequest(
        event("account.updated", {
          id: connectedAccountId,
          object: "account",
          details_submitted: true,
          charges_enabled: true,
          payouts_enabled: false,
        }),
      ),
    );

    expect(response.status).toBe(200);
    expect(accountUpdateQuery.update).toHaveBeenCalledWith({
      details_submitted: true,
      charges_enabled: true,
      payouts_enabled: false,
    });
    expect(accountUpdateQuery.eq).toHaveBeenCalledWith(
      "stripe_account_id",
      connectedAccountId,
    );
  });

  it("acknowledges account updates for unknown connected accounts", async () => {
    const unknownAccountId = "acct_other_application";
    const response = await POST(
      webhookRequest({
        ...event("account.updated", {
          id: unknownAccountId,
          object: "account",
          details_submitted: true,
          charges_enabled: true,
          payouts_enabled: true,
        }),
        account: unknownAccountId,
      }),
    );

    expect(response.status).toBe(200);
    expect(accountUpdateQuery.update).toHaveBeenCalledWith({
      details_submitted: true,
      charges_enabled: true,
      payouts_enabled: true,
    });
    expect(accountUpdateQuery.eq).toHaveBeenCalledWith(
      "stripe_account_id",
      unknownAccountId,
    );
  });

  it("acknowledges unknown shared-sandbox events without database access", async () => {
    const response = await POST(
      webhookRequest(event("invoice.created", { id: "in_other_app" })),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ received: true });
    expect(createServiceRoleSupabaseClientMock).not.toHaveBeenCalled();
  });
});
