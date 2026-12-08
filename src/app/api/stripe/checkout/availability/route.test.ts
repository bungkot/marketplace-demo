import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { accountQuery, createServiceRoleSupabaseClientMock, listingQuery } =
  vi.hoisted(() => {
    const listingQuery = {
      select: vi.fn(),
      eq: vi.fn(),
      maybeSingle: vi.fn(),
    };
    const accountQuery = {
      select: vi.fn(),
      eq: vi.fn(),
      maybeSingle: vi.fn(),
    };
    listingQuery.select.mockReturnValue(listingQuery);
    listingQuery.eq.mockReturnValue(listingQuery);
    accountQuery.select.mockReturnValue(accountQuery);
    accountQuery.eq.mockReturnValue(accountQuery);
    const fromMock = vi.fn((table: string) =>
      table === "listings" ? listingQuery : accountQuery,
    );

    return {
      accountQuery,
      createServiceRoleSupabaseClientMock: vi.fn(() => ({ from: fromMock })),
      listingQuery,
    };
  });

vi.mock("@/lib/supabase/admin", () => ({
  createServiceRoleSupabaseClient: createServiceRoleSupabaseClientMock,
}));

import { GET } from "./route";

const listingId = "550e8400-e29b-41d4-a716-446655440000";

function availabilityRequest(query = `listingId=${listingId}`) {
  return new Request(
    `https://marketplace.test/api/stripe/checkout/availability?${query}`,
  );
}

describe("GET /api/stripe/checkout/availability", () => {
  beforeEach(() => {
    listingQuery.maybeSingle.mockResolvedValue({
      data: {
        id: listingId,
        seller_email: "seller@example.com",
        status: "active",
        price: 19.99,
      },
      error: null,
    });
    accountQuery.maybeSingle.mockResolvedValue({
      data: {
        details_submitted: true,
        charges_enabled: true,
        payouts_enabled: true,
      },
      error: null,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("reports availability without exposing seller account state", async () => {
    const response = await GET(availabilityRequest());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: { available: true } });
  });

  it("does not report sold or unready listings as purchasable", async () => {
    accountQuery.maybeSingle.mockResolvedValue({
      data: {
        details_submitted: true,
        charges_enabled: false,
        payouts_enabled: true,
      },
      error: null,
    });

    const unreadyResponse = await GET(availabilityRequest());
    expect(await unreadyResponse.json()).toEqual({
      data: { available: false },
    });

    listingQuery.maybeSingle.mockResolvedValue({
      data: {
        id: listingId,
        seller_email: "seller@example.com",
        status: "sold",
        price: 19.99,
      },
      error: null,
    });
    const soldResponse = await GET(availabilityRequest());

    expect(await soldResponse.json()).toEqual({ data: { available: false } });
    expect(accountQuery.maybeSingle).toHaveBeenCalledOnce();
  });
});
