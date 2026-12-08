import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";

const {
  accountQuery,
  createServiceRoleSupabaseClientMock,
  getStripeServerClientMock,
  listingQuery,
  stripeClient,
} = vi.hoisted(() => {
  const listingQuery = {
    select: vi.fn(),
    eq: vi.fn(),
    limit: vi.fn(),
    maybeSingle: vi.fn(),
  };
  const accountQuery = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
    upsert: vi.fn(),
  };
  listingQuery.select.mockReturnValue(listingQuery);
  listingQuery.eq.mockReturnValue(listingQuery);
  listingQuery.limit.mockReturnValue(listingQuery);
  accountQuery.select.mockReturnValue(accountQuery);
  accountQuery.eq.mockReturnValue(accountQuery);

  const fromMock = vi.fn((table: string) =>
    table === "listings" ? listingQuery : accountQuery,
  );
  const stripeClient = {
    accounts: { retrieve: vi.fn() },
  };

  return {
    accountQuery,
    createServiceRoleSupabaseClientMock: vi.fn(() => ({ from: fromMock })),
    getStripeServerClientMock: vi.fn(() => stripeClient),
    listingQuery,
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
    getStripeServerClient: getStripeServerClientMock,
  };
});

import { POST } from "./route";

const incompleteAccount = {
  id: "acct_private_test",
  object: "account",
  details_submitted: true,
  charges_enabled: false,
  payouts_enabled: false,
} as Stripe.Account;

function refreshRequest(email: string) {
  return new Request("https://marketplace.test/api/stripe/connect/refresh", {
    method: "POST",
    headers: {
      origin: "https://marketplace.test",
      "content-type": "application/json",
    },
    body: JSON.stringify({ email }),
  });
}

describe("POST /api/stripe/connect/refresh", () => {
  beforeEach(() => {
    listingQuery.maybeSingle.mockResolvedValue({
      data: { id: "listing-id" },
      error: null,
    });
    accountQuery.maybeSingle.mockResolvedValue({
      data: { stripe_account_id: "acct_private_test" },
      error: null,
    });
    accountQuery.upsert.mockResolvedValue({ error: null });
    stripeClient.accounts.retrieve.mockResolvedValue(incompleteAccount);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("retrieves and persists Stripe state instead of trusting the redirect", async () => {
    const response = await POST(refreshRequest("seller@example.com"));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(stripeClient.accounts.retrieve).toHaveBeenCalledWith(
      "acct_private_test",
    );
    expect(accountQuery.upsert).toHaveBeenCalledWith(
      {
        seller_email: "seller@example.com",
        stripe_account_id: "acct_private_test",
        details_submitted: true,
        charges_enabled: false,
        payouts_enabled: false,
      },
      { onConflict: "seller_email" },
    );
    expect(payload).toEqual({ data: { status: "incomplete" } });
    expect(JSON.stringify(payload)).not.toContain("acct_private_test");
  });

  it("does not retrieve Stripe state when no connected account is stored", async () => {
    accountQuery.maybeSingle.mockResolvedValue({ data: null, error: null });

    const response = await POST(refreshRequest("seller@example.com"));

    expect(response.status).toBe(404);
    expect(stripeClient.accounts.retrieve).not.toHaveBeenCalled();
  });
});
