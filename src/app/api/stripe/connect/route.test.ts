import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";

const {
  accountQuery,
  createServiceRoleSupabaseClientMock,
  getStripeOnboardingUrlsMock,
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
    accounts: {
      create: vi.fn(),
      retrieve: vi.fn(),
    },
    accountLinks: { create: vi.fn() },
  };

  return {
    accountQuery,
    createServiceRoleSupabaseClientMock: vi.fn(() => ({ from: fromMock })),
    getStripeOnboardingUrlsMock: vi.fn(),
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
    getStripeOnboardingUrls: getStripeOnboardingUrlsMock,
    getStripeServerClient: getStripeServerClientMock,
  };
});

import { POST } from "./route";

const incompleteAccount = {
  id: "acct_private_test",
  object: "account",
  details_submitted: false,
  charges_enabled: false,
  payouts_enabled: false,
} as Stripe.Account;

const completeAccount = {
  ...incompleteAccount,
  details_submitted: true,
  charges_enabled: true,
  payouts_enabled: true,
} as Stripe.Account;

function connectRequest(body: unknown) {
  return new Request("https://marketplace.test/api/stripe/connect", {
    method: "POST",
    headers: {
      origin: "https://marketplace.test",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/stripe/connect", () => {
  beforeEach(() => {
    listingQuery.maybeSingle.mockResolvedValue({
      data: { id: "listing-id" },
      error: null,
    });
    accountQuery.maybeSingle.mockResolvedValue({ data: null, error: null });
    accountQuery.upsert.mockResolvedValue({ error: null });
    getStripeOnboardingUrlsMock.mockReturnValue({
      returnUrl: "https://marketplace.test/settings/stripe?stripe=return",
      refreshUrl: "https://marketplace.test/settings/stripe?stripe=refresh",
    });
    stripeClient.accounts.create.mockResolvedValue(incompleteAccount);
    stripeClient.accounts.retrieve.mockResolvedValue(completeAccount);
    stripeClient.accountLinks.create.mockResolvedValue({
      url: "https://connect.stripe.com/setup/test-link",
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("rejects malformed emails before contacting the data or payment services", async () => {
    const response = await POST(connectRequest({ email: "not-an-email" }));

    expect(response.status).toBe(400);
    expect(createServiceRoleSupabaseClientMock).not.toHaveBeenCalled();
    expect(getStripeServerClientMock).not.toHaveBeenCalled();
    expect(stripeClient.accounts.create).not.toHaveBeenCalled();
  });

  it("rejects emails that do not match a marketplace listing", async () => {
    listingQuery.maybeSingle.mockResolvedValue({ data: null, error: null });

    const response = await POST(
      connectRequest({ email: "unknown@example.com" }),
    );

    expect(response.status).toBe(404);
    expect(stripeClient.accounts.create).not.toHaveBeenCalled();
    expect(stripeClient.accounts.retrieve).not.toHaveBeenCalled();
  });

  it("creates an Express account, saves readiness, and returns a hosted link", async () => {
    const response = await POST(
      connectRequest({ email: " Seller@Example.com " }),
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(listingQuery.eq).toHaveBeenCalledWith(
      "seller_email",
      "seller@example.com",
    );
    expect(stripeClient.accounts.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "seller@example.com",
        controller: expect.objectContaining({
          stripe_dashboard: { type: "express" },
          requirement_collection: "stripe",
        }),
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
      }),
      expect.objectContaining({
        idempotencyKey: expect.stringMatching(/^seller-account-/),
      }),
    );
    expect(accountQuery.upsert).toHaveBeenCalledWith(
      {
        seller_email: "seller@example.com",
        stripe_account_id: "acct_private_test",
        details_submitted: false,
        charges_enabled: false,
        payouts_enabled: false,
      },
      { onConflict: "seller_email" },
    );
    expect(stripeClient.accountLinks.create).toHaveBeenCalledWith({
      account: "acct_private_test",
      type: "account_onboarding",
      return_url: "https://marketplace.test/settings/stripe?stripe=return",
      refresh_url: "https://marketplace.test/settings/stripe?stripe=refresh",
    });
    expect(payload).toEqual({
      data: {
        status: "incomplete",
        onboardingUrl: "https://connect.stripe.com/setup/test-link",
      },
    });
    expect(JSON.stringify(payload)).not.toContain("acct_private_test");
  });

  it("reuses and refreshes an existing account without creating another", async () => {
    accountQuery.maybeSingle.mockResolvedValue({
      data: { stripe_account_id: "acct_existing_test" },
      error: null,
    });

    const response = await POST(
      connectRequest({ email: "seller@example.com" }),
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(stripeClient.accounts.retrieve).toHaveBeenCalledWith(
      "acct_existing_test",
    );
    expect(stripeClient.accounts.create).not.toHaveBeenCalled();
    expect(stripeClient.accountLinks.create).not.toHaveBeenCalled();
    expect(accountQuery.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        details_submitted: true,
        charges_enabled: true,
        payouts_enabled: true,
      }),
      { onConflict: "seller_email" },
    );
    expect(payload).toEqual({ data: { status: "complete" } });
  });
});
