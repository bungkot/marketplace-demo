import { beforeEach, describe, expect, it, vi } from "vitest";

const { createServerSupabaseClient, range } = vi.hoisted(() => ({
  createServerSupabaseClient: vi.fn(),
  range: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient,
}));

describe("listings route", () => {
  beforeEach(() => {
    vi.resetModules();
    createServerSupabaseClient.mockReset();
    range.mockReset();
  });

  it("uses response headers when Next.js supplies the route context", async () => {
    const query = {
      select: vi.fn(),
      eq: vi.fn(),
      order: vi.fn(),
      range,
    };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.order.mockReturnValue(query);
    range.mockResolvedValue({ data: [], error: null, count: 0 });
    createServerSupabaseClient.mockResolvedValue({ from: () => query });

    const { GET } = await import("./route");
    const response = await GET(
      new Request("https://marketplace.test/api/listings"),
      { params: Promise.resolve({}) },
    );

    expect(response.status).toBe(200);
    expect(createServerSupabaseClient).toHaveBeenCalledWith(
      expect.any(Headers),
    );
  });
});
