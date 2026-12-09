import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { createServerClientMock, getUserMock } = vi.hoisted(() => ({
  createServerClientMock: vi.fn(),
  getUserMock: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: createServerClientMock,
}));

import { proxy } from "./proxy";

describe("route authentication proxy", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://supabase.example");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publishable-test-key");
    createServerClientMock.mockReturnValue({
      auth: { getUser: getUserMock },
    });
    getUserMock.mockResolvedValue({
      data: { user: null },
      error: { name: "AuthSessionMissingError", status: 401 },
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("leaves marketplace listings, Stripe setup, and auth callbacks public", async () => {
    const homeResponse = await proxy(
      new NextRequest("https://marketplace.example/"),
    );
    const listingResponse = await proxy(
      new NextRequest(
        "https://marketplace.example/item/550e8400-e29b-41d4-a716-446655440000",
      ),
    );
    const stripeSetupResponse = await proxy(
      new NextRequest("https://marketplace.example/settings/stripe"),
    );
    const checkoutSuccessResponse = await proxy(
      new NextRequest(
        "https://marketplace.example/checkout/success?session_id=cs_test_order",
      ),
    );
    const callbackResponse = await proxy(
      new NextRequest("https://marketplace.example/auth/callback?code=example"),
    );

    expect(homeResponse.headers.get("x-middleware-next")).toBe("1");
    expect(listingResponse.headers.get("x-middleware-next")).toBe("1");
    expect(stripeSetupResponse.headers.get("x-middleware-next")).toBe("1");
    expect(checkoutSuccessResponse.headers.get("x-middleware-next")).toBe("1");
    expect(callbackResponse.headers.get("x-middleware-next")).toBe("1");
    expect(createServerClientMock).not.toHaveBeenCalled();
  });

  it("redirects unauthenticated page requests to sign-in and preserves their destination", async () => {
    const response = await proxy(
      new NextRequest(
        "https://marketplace.example/category/electronics?search=lamp",
      ),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://marketplace.example/auth?next=%2Fcategory%2Felectronics%3Fsearch%3Dlamp",
    );
  });

  it("preserves refreshed auth cookies and cache headers on redirects", async () => {
    createServerClientMock.mockImplementation(
      (_url, _key, options) => ({
        auth: {
          getUser: async () => {
            options.cookies.setAll(
              [{ name: "sb-session", value: "refreshed", options: { path: "/" } }],
              { "Cache-Control": "private, no-store" },
            );
            return {
              data: { user: null },
              error: { name: "AuthSessionMissingError", status: 401 },
            };
          },
        },
      }),
    );

    const response = await proxy(
      new NextRequest("https://marketplace.example/create"),
    );

    expect(response.headers.get("set-cookie")).toContain("sb-session=refreshed");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("allows authenticated requests and redirects authenticated users away from sign-in", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "buyer-id" } },
      error: null,
    });

    const protectedResponse = await proxy(
      new NextRequest("https://marketplace.example/item/listing-id"),
    );
    const authResponse = await proxy(
      new NextRequest("https://marketplace.example/auth"),
    );

    expect(protectedResponse.headers.get("x-middleware-next")).toBe("1");
    expect(authResponse.headers.get("location")).toBe(
      "https://marketplace.example/",
    );
  });

  it("surfaces authentication service failures instead of treating them as logged out", async () => {
    getUserMock.mockRejectedValue(new Error("Auth service unavailable"));

    await expect(
      proxy(new NextRequest("https://marketplace.example/create")),
    ).rejects.toThrow("Auth service unavailable");
  });
});
